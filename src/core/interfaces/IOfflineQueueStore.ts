export type OfflineQueueItem = {
  clientIdempotencyKey: string
  endpoint: string
  payload: unknown
  createdAt: string
}

export interface IOfflineQueueStore {
  enqueue(item: OfflineQueueItem): Promise<void>
  listUnsynced(): Promise<OfflineQueueItem[]>
  countUnsynced(): Promise<number>
  markSynced(clientIdempotencyKey: string): Promise<void>
}