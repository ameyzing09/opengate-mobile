export type CachedFlatRow = {
  flatId: string
  wing: string
  flatNumber: string
  occupancyStatus: string
  updatedAt: string
}

export interface ICachedFlatsStore {
  upsertFlats(rows: CachedFlatRow[]): Promise<void>
  listFlats(): Promise<CachedFlatRow[]>
  clearFlats(): Promise<void>
}