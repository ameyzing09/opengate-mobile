jest.mock('expo-crypto', () => ({
  randomUUID: () => 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
}))

import { File, Paths } from 'expo-file-system'
import { GateService } from '@/core/gate/GateService'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { INetworkMonitor } from '@/core/interfaces/INetworkMonitor'
import type { IOfflineQueueStore } from '@/core/interfaces/IOfflineQueueStore'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { mergeGateEntries } from '@/core/gate/mergeGateEntries'
import { FlatDirectoryCacheService } from '@/core/gate/FlatDirectoryCacheService'
import { seedUploadFile } from '@/core/http/seedUploadFile.fixture'

const society = { baseUrl: 'https://api.example.com', societyCode: 'D', societyName: 'D', defaultLocale: 'en', selfRegistrationEnabled: true }

function entry(overrides: Record<string, unknown> = {}) {
  return {
    id: 'e1',
    clientIdempotencyKey: '11111111-1111-1111-1111-111111111111',
    flatId: 'f1',
    entryType: 'VISITOR' as const,
    status: 'PENDING' as const,
    hasPhoto: false,
    isHighPriority: false,
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T01:00:00.000Z',
    ...overrides,
  }
}

describe('GateService', () => {
  it('uploads photo then creates entry when online', async () => {
    await seedUploadFile('c.jpg')
    const http: IHttpClient = {
      request: jest.fn(async (path: string) => {
        if (path.endsWith('/photos')) return { photoObjectKey: 'photo-key' }
        if (path.endsWith('/entries')) return entry({ hasPhoto: true })
        return { data: [entry()], version: '1' }
      }),
    }
    const gate = buildGate(http, { online: true })
    const created = await gate.createEntry(
      { flatId: 'f1', flatNumber: '101', entryType: 'VISITOR' },
      'file:///a.jpg',
    )
    expect(created.hasPhoto).toBe(true)
    expect(http.request).toHaveBeenCalledWith('/api/v1/gate/photos', expect.objectContaining({ method: 'POST' }))
  })

  it('queues offline without crashing when photo upload is skipped', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const queue = createQueue()
    const gate = buildGate(http, { online: false, queue })
    const created = await gate.createEntry(
      { flatId: 'f1', flatNumber: '101', entryType: 'VISITOR' },
      'file:///a.jpg',
    )
    expect(created.status).toBe('QUEUED_OFFLINE')
    expect(queue.enqueue).toHaveBeenCalled()
    expect(http.request).not.toHaveBeenCalled()
  })

  it('sync-batch removes synced keys and retains failed rows', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        synced: [entry({ clientIdempotencyKey: 'ok-key' })],
        alreadyExisted: [],
        failed: [{ clientIdempotencyKey: 'bad-key', reason: 'SYNC_REJECTED' }],
      }),
    }
    const queue = createQueue([
      {
        id: '1',
        clientIdempotencyKey: 'ok-key',
        payloadJson: JSON.stringify({ clientIdempotencyKey: 'ok-key', flatId: 'f', flatNumber: '1', entryType: 'VISITOR', isOfflineCaptured: true, clientCapturedAt: 't' }),
        createdAt: 't',
        retryCount: 0,
        lastError: null,
      },
      {
        id: '2',
        clientIdempotencyKey: 'bad-key',
        payloadJson: JSON.stringify({ clientIdempotencyKey: 'bad-key', flatId: 'f', flatNumber: '1', entryType: 'VISITOR', isOfflineCaptured: true, clientCapturedAt: 't' }),
        createdAt: 't',
        retryCount: 0,
        lastError: null,
      },
    ])
    const gate = buildGate(http, { queue })
    await gate.flushOfflineQueue()
    expect(queue.removeByKeys).toHaveBeenCalledWith(['ok-key'])
    expect(queue.markError).toHaveBeenCalledWith('bad-key', 'SYNC_REJECTED')
  })

  it('deduplicates merged entries by clientIdempotencyKey', () => {
    const merged = mergeGateEntries(
      [entry({ createdAt: '2026-01-01T01:00:00.000Z' })],
      [entry({ status: 'QUEUED_OFFLINE', createdAt: '2026-01-02T01:00:00.000Z' })],
    )
    expect(merged).toHaveLength(1)
    expect(merged[0]?.status).toBe('QUEUED_OFFLINE')
  })

  it('does not persist phone or email in cached flats payload', async () => {
    const rows: unknown[] = []
    const flatsStore = {
      upsertFlats: jest.fn(async (payload: unknown) => rows.push(payload)),
      listFlats: jest.fn().mockResolvedValue([]),
      clearFlats: jest.fn(),
    }
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        items: [{ flatId: 'f1', wing: 'A', flatNumber: '101', occupancyStatus: 'OCCUPIED' }],
        updatedAt: '2026-01-01T00:00:00.000Z',
      }),
    }
    const service = new FlatDirectoryCacheService(http, flatsStore, {
      isOnline: async () => true,
      subscribe: () => () => undefined,
    })
    await service.refreshDirectory()
    expect(JSON.stringify(rows)).not.toMatch(/phone|email|kyc/i)
  })

  it('posts OpenAPI-aligned body without flatNumber or wing', async () => {
    const http: IHttpClient = {
      request: jest.fn(async (path: string, init?: { method?: string; body?: unknown }) => {
        if (path.endsWith('/entries') && init?.method === 'POST') return entry()
        return { data: [], version: '1' }
      }),
    }
    const gate = buildGate(http, { online: true })
    await gate.createEntry({
      flatId: 'f1',
      flatNumber: '304',
      wing: 'B',
      entryType: 'VISITOR',
      vehicleNumber: '  ',
      visitorName: 'Ada',
    })
    const postCall = (http.request as jest.Mock).mock.calls.find(
      (c: [string, { method?: string }]) => c[0] === '/api/v1/gate/entries' && c[1]?.method === 'POST',
    )
    expect(postCall?.[1]?.body).toEqual({
      clientIdempotencyKey: expect.any(String),
      flatId: 'f1',
      entryType: 'VISITOR',
      visitorName: 'Ada',
      isOfflineCaptured: false,
      clientCapturedAt: expect.any(String),
    })
  })

  it('does not enqueue HTTP 400 validation errors when online', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockRejectedValue(new ApiRequestError('Validation failed', 400)),
    }
    const queue = createQueue()
    const gate = buildGate(http, { online: true, queue })
    await expect(
      gate.createEntry({ flatId: 'f1', flatNumber: '101', entryType: 'VISITOR' }),
    ).rejects.toThrow('Validation failed')
    expect(queue.enqueue).not.toHaveBeenCalled()
  })

  it('enqueues on offline transport errors when online', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockRejectedValue(new ApiRequestError('You appear offline.', null, 'OFFLINE')),
    }
    const queue = createQueue()
    const gate = buildGate(http, { online: true, queue })
    const created = await gate.createEntry({ flatId: 'f1', flatNumber: '101', entryType: 'VISITOR' })
    expect(created.status).toBe('QUEUED_OFFLINE')
    expect(queue.enqueue).toHaveBeenCalled()
  })

  it('propagates 409 and 502 errors from decide', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockRejectedValueOnce(new ApiRequestError('conflict', 409))
        .mockRejectedValueOnce(new ApiRequestError('Gateway error — try again shortly.', 502)),
    }
    const gate = buildGate(http)
    await expect(gate.decide('id', 'APPROVED')).rejects.toThrow('conflict')
    await expect(gate.decide('id', 'DENIED')).rejects.toThrow('Gateway')
  })
})

function createQueue(rows: IOfflineQueueStore extends { listPending(): Promise<infer R> } ? R : never = []) {
  return {
    enqueue: jest.fn(),
    listPending: jest.fn().mockResolvedValue(rows),
    countPending: jest.fn(),
    markError: jest.fn(),
    removeByKeys: jest.fn(),
    upsertFlats: jest.fn(),
    listFlats: jest.fn(),
    clearFlats: jest.fn(),
  }
}

function buildGate(
  http: IHttpClient,
  opts: { online?: boolean; queue?: ReturnType<typeof createQueue> } = {},
) {
  const network: INetworkMonitor = {
    isOnline: async () => opts.online ?? true,
    subscribe: () => () => undefined,
  }
  const queue = opts.queue ?? createQueue()
  const session: IAuthSessionStore = {
    getAccessToken: () => 'token',
    setAccessToken: jest.fn(),
    getUser: () => null,
    setUser: jest.fn(),
    loadRefreshToken: jest.fn(),
    saveRefreshToken: jest.fn(),
    loadSocietyConfig: jest.fn().mockResolvedValue(society),
    saveSocietyConfig: jest.fn(),
    clearSession: jest.fn(),
    clearSociety: jest.fn(),
  }
  const photo: IPhotoCompressionService = {
    compressImageForUpload: jest.fn().mockImplementation(async () => ({
      uri: new File(Paths.cache, 'c.jpg').uri,
      name: 'c.jpg',
      type: 'image/jpeg',
    })),
  }
  const media: IAuthenticatedMediaCache = {
    resolveAuthenticatedUri: jest.fn(),
    evict: jest.fn(),
    clearAll: jest.fn(),
  }
  return new GateService(http, queue, network, session, photo, media)
}