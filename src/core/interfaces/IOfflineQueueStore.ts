export type OfflineGateQueueRow = {
  id: string
  clientIdempotencyKey: string
  payloadJson: string
  createdAt: string
  retryCount: number
  lastError: string | null
}

export type OfflineGateEnqueueInput = {
  id: string
  clientIdempotencyKey: string
  payloadJson: string
  createdAt: string
}

export interface IOfflineQueueStore {
  enqueue(item: OfflineGateEnqueueInput): Promise<void>
  listPending(): Promise<OfflineGateQueueRow[]>
  countPending(): Promise<number>
  markError(clientIdempotencyKey: string, message: string): Promise<void>
  removeByKeys(clientIdempotencyKeys: string[]): Promise<void>
}