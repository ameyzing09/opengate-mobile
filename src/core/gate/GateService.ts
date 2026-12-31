import * as Crypto from 'expo-crypto'
import {
  gateEntrySchema,
  parseGateEntryList,
  photoUploadResponseSchema,
  syncBatchResultSchema,
  type GateEntry,
} from '@/core/api/gateSchemas'
import { buildQueuedGateEntry } from '@/core/gate/buildQueuedGateEntry'
import { mergeGateEntries } from '@/core/gate/mergeGateEntries'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { INetworkMonitor } from '@/core/interfaces/INetworkMonitor'
import type { IOfflineQueueStore } from '@/core/interfaces/IOfflineQueueStore'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'
import { joinUrl } from '@/core/http/urlUtils'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { shouldQueueGateEntryOnFailure } from '@/core/gate/shouldQueueGateEntryOnFailure'
import {
  toCreateGateEntryDto,
  type GateEntryQueuePayload,
} from '@/core/gate/toCreateGateEntryDto'

export type CreateGateEntryInput = {
  flatId: string
  flatNumber: string
  wing?: string
  entryType: GateEntry['entryType']
  visitorName?: string
  deliveryPartner?: GateEntry['deliveryPartner']
  vehicleNumber?: string
  note?: string
}

type CreateGateEntryPayload = GateEntryQueuePayload

export class GateService {
  private flushBound = false
  private readonly photoRemoteByEntry = new Map<string, string>()

  constructor(
    private readonly http: IHttpClient,
    private readonly offlineStore: IOfflineQueueStore,
    private readonly networkMonitor: INetworkMonitor,
    private readonly sessionStore: IAuthSessionStore,
    private readonly photoCompression: IPhotoCompressionService,
    private readonly mediaCache: IAuthenticatedMediaCache,
  ) {}

  bindOnlineFlush(): () => void {
    if (this.flushBound) {
      return () => undefined
    }
    this.flushBound = true
    let wasOnline = true
    return this.networkMonitor.subscribe((online) => {
      if (online && !wasOnline) {
        void this.flushOfflineQueue()
      }
      wasOnline = online
    })
  }

  async listEntries(): Promise<GateEntry[]> {
    const [remote, queued] = await Promise.all([
      this.fetchRemoteEntries(),
      this.listQueuedEntries(),
    ])
    return mergeGateEntries(remote, queued)
  }

  async listPendingForResident(): Promise<GateEntry[]> {
    const raw = await this.http.request<unknown>('/api/v1/gate/entries/pending')
    return parseGateEntryList(raw).filter((e) => e.status === 'PENDING')
  }

  async createEntry(input: CreateGateEntryInput, photoUri?: string): Promise<GateEntry> {
    const clientIdempotencyKey = Crypto.randomUUID()
    const clientCapturedAt = new Date().toISOString()
    let photoObjectKey: string | undefined
    const online = await this.networkMonitor.isOnline()
    if (online && photoUri) {
      try {
        photoObjectKey = await this.uploadPhoto(photoUri)
      } catch {
        photoObjectKey = undefined
      }
    }
    const payload: CreateGateEntryPayload = {
      ...input,
      clientIdempotencyKey,
      isOfflineCaptured: !online,
      clientCapturedAt,
      photoObjectKey,
    }
    if (!online) {
      return this.persistQueued(payload)
    }
    try {
      const raw = await this.http.request<unknown>('/api/v1/gate/entries', {
        method: 'POST',
        body: toCreateGateEntryDto(payload),
      })
      return gateEntrySchema.parse(raw)
    } catch (error) {
      if (shouldQueueGateEntryOnFailure(error)) {
        return this.persistQueued({ ...payload, isOfflineCaptured: true })
      }
      throw error
    }
  }

  async flushOfflineQueue(): Promise<void> {
    const rows = await this.offlineStore.listPending()
    if (rows.length === 0) {
      return
    }
    const entries = rows.map((row) =>
      toCreateGateEntryDto(JSON.parse(row.payloadJson) as CreateGateEntryPayload),
    )
    try {
      const raw = await this.http.request<unknown>('/api/v1/gate/entries/sync-batch', {
        method: 'POST',
        body: { entries },
      })
      const batch = syncBatchResultSchema.parse(raw)
      const cleared = new Set(
        [...batch.synced, ...batch.alreadyExisted].map((e) => e.clientIdempotencyKey),
      )
      await this.offlineStore.removeByKeys([...cleared])
      for (const fail of batch.failed) {
        await this.offlineStore.markError(fail.clientIdempotencyKey, fail.reason)
      }
    } catch (error) {
      const message = getApiErrorMessage(error)
      for (const row of rows) {
        await this.offlineStore.markError(row.clientIdempotencyKey, message)
      }
      throw error
    }
  }

  async decide(
    entryId: string,
    status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE',
  ): Promise<GateEntry> {
    const raw = await this.http.request<unknown>(`/api/v1/gate/entries/${entryId}/decision`, {
      method: 'PATCH',
      body: { status },
    })
    return gateEntrySchema.parse(raw)
  }

  async fetchEntryPhotoUri(entryId: string): Promise<string> {
    const remote = await this.entryPhotoRemoteUrl(entryId)
    this.photoRemoteByEntry.set(entryId, remote)
    return this.mediaCache.resolveAuthenticatedUri(remote)
  }

  async evictPhoto(entryId: string): Promise<void> {
    const remote = this.photoRemoteByEntry.get(entryId)
    if (remote) {
      await this.mediaCache.evict(remote)
      this.photoRemoteByEntry.delete(entryId)
    }
  }

  async listQueuedEntries(): Promise<GateEntry[]> {
    const rows = await this.offlineStore.listPending()
    return rows.map((row) => {
      const payload = JSON.parse(row.payloadJson) as CreateGateEntryPayload
      return buildQueuedGateEntry(payload, {
        wing: payload.wing,
        flatNumber: payload.flatNumber,
      })
    })
  }

  private async fetchRemoteEntries(): Promise<GateEntry[]> {
    const raw = await this.http.request<unknown>('/api/v1/gate/entries/pending')
    return parseGateEntryList(raw)
  }

  private async persistQueued(payload: CreateGateEntryPayload): Promise<GateEntry> {
    await this.offlineStore.enqueue({
      id: payload.clientIdempotencyKey,
      clientIdempotencyKey: payload.clientIdempotencyKey,
      payloadJson: JSON.stringify(payload),
      createdAt: new Date().toISOString(),
    })
    return buildQueuedGateEntry(payload, {
      wing: payload.wing,
      flatNumber: payload.flatNumber,
    })
  }

  private async uploadPhoto(photoUri: string): Promise<string> {
    const part = await this.photoCompression.compressImageForUpload(photoUri)
    const form = new FormData()
    form.append('file', {
      uri: part.uri,
      name: part.name,
      type: part.type,
    } as unknown as Blob)
    const raw = await this.http.request<unknown>('/api/v1/gate/photos', {
      method: 'POST',
      bodyForm: form,
    })
    return photoUploadResponseSchema.parse(raw).photoObjectKey
  }

  private async entryPhotoRemoteUrl(entryId: string): Promise<string> {
    const config = await this.sessionStore.loadSocietyConfig()
    if (!config?.baseUrl) {
      throw new Error('Society is not bound')
    }
    return joinUrl(config.baseUrl, `/api/v1/gate/entries/${entryId}/photo`)
  }
}