import {
  flatDirectoryItemSchema,
  flatsDirectoryResponseSchema,
  type FlatDirectoryItem,
} from '@/core/api/gateSchemas'
import type { ICachedFlatsStore } from '@/core/interfaces/ICachedFlatsStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { INetworkMonitor } from '@/core/interfaces/INetworkMonitor'

export class FlatDirectoryCacheService {
  constructor(
    private readonly http: IHttpClient,
    private readonly flatsStore: ICachedFlatsStore,
    private readonly networkMonitor: INetworkMonitor,
  ) {}

  async refreshDirectory(): Promise<FlatDirectoryItem[]> {
    const online = await this.networkMonitor.isOnline()
    if (!online) {
      return this.listCachedFlats()
    }
    try {
      const raw = await this.http.request<unknown>('/api/v1/gate/flats-directory')
      const parsed = flatsDirectoryResponseSchema.parse(raw)
      const rows = parsed.items.map((item) => flatDirectoryItemSchema.parse(item))
      await this.flatsStore.upsertFlats(
        rows.map((row) => ({
          flatId: row.flatId,
          wing: row.wing,
          flatNumber: row.flatNumber,
          occupancyStatus: row.occupancyStatus,
          updatedAt: parsed.updatedAt,
        })),
      )
      return rows
    } catch {
      return this.listCachedFlats()
    }
  }

  async listCachedFlats(): Promise<FlatDirectoryItem[]> {
    const rows = await this.flatsStore.listFlats()
    return rows.map((row) => ({
      flatId: row.flatId,
      wing: row.wing,
      flatNumber: row.flatNumber,
      occupancyStatus: row.occupancyStatus as FlatDirectoryItem['occupancyStatus'],
    }))
  }

  async listWings(): Promise<string[]> {
    const flats = await this.listCachedFlats()
    return [...new Set(flats.map((f) => f.wing))].sort()
  }
}