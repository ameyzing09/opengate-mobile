import { SqliteOfflineStore } from '@/core/adapters/SqliteOfflineStore'

const rows: Record<string, Record<string, unknown>[]> = {
  cached_flats: [],
  offline_gate_queue: [],
}

const mockDb = {
  execAsync: jest.fn(async () => undefined),
  withTransactionAsync: jest.fn(async (fn: () => Promise<void>) => fn()),
  runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
  if (sql.includes('INSERT INTO offline_gate_queue')) {
      const table = rows.offline_gate_queue
      const key = params[1] as string
      if (table.some((row) => row.client_idempotency_key === key)) {
        throw new Error('UNIQUE constraint failed: offline_gate_queue.client_idempotency_key')
      }
      table.push({
        id: params[0],
        client_idempotency_key: key,
        payload_json: params[2],
        created_at: params[3],
        retry_count: 0,
        last_error: null,
      })
    }
    if (sql.includes('INSERT INTO cached_flats')) {
      rows.cached_flats.push({
        flat_id: params[0],
        wing: params[1],
        flat_number: params[2],
        occupancy_status: params[3],
        updated_at: params[4],
      })
    }
    if (sql.includes('UPDATE offline_gate_queue')) {
      const row = rows.offline_gate_queue.find((entry) => entry.client_idempotency_key === params[1])
      if (row) {
        row.retry_count = Number(row.retry_count) + 1
        row.last_error = params[0]
      }
    }
    if (sql.startsWith('DELETE FROM offline_gate_queue')) {
      rows.offline_gate_queue = rows.offline_gate_queue.filter(
        (entry) => !params.includes(entry.client_idempotency_key),
      )
    }
  }),
  getAllAsync: jest.fn(async (sql: string) => {
    if (sql.includes('cached_flats')) {
      return rows.cached_flats
    }
    return rows.offline_gate_queue
  }),
  getFirstAsync: jest.fn(async (sql: string) => {
    if (sql.includes('COUNT')) {
      return { count: rows.offline_gate_queue.length }
    }
    return null
  }),
}

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => mockDb),
}))

describe('SqliteOfflineStore', () => {
  beforeEach(() => {
    rows.cached_flats = []
    rows.offline_gate_queue = []
    jest.clearAllMocks()
  })

  it('handles duplicate clientIdempotencyKey conflicts and retry tracking', async () => {
    const store = new SqliteOfflineStore()
    await store.enqueue({
      id: '1',
      clientIdempotencyKey: '11111111-1111-1111-1111-111111111111',
      payloadJson: '{"x":1}',
      createdAt: new Date().toISOString(),
    })
    await expect(
      store.enqueue({
        id: '2',
        clientIdempotencyKey: '11111111-1111-1111-1111-111111111111',
        payloadJson: '{"x":2}',
        createdAt: new Date().toISOString(),
      }),
    ).rejects.toThrow('UNIQUE constraint failed')

    await store.markError('11111111-1111-1111-1111-111111111111', 'sync failed')
    const pending = await store.listPending()
    expect(pending[0]?.retryCount).toBe(1)
    expect(pending[0]?.lastError).toBe('sync failed')
    await store.removeByKeys(['11111111-1111-1111-1111-111111111111'])
    expect(await store.countPending()).toBe(0)
  })

  it('enforces the guard privacy wall on cached_flats columns', async () => {
    const store = new SqliteOfflineStore()
    await store.upsertFlats([
      {
        flatId: 'flat-1',
        wing: 'B',
        flatNumber: '304',
        occupancyStatus: 'OWNER',
        updatedAt: new Date().toISOString(),
      },
    ])
    const schemaSql = String(mockDb.execAsync.mock.calls[0]?.[0] ?? '')
    expect(schemaSql).toContain('cached_flats')
    expect(schemaSql).not.toMatch(/phone|email|kyc|resident_name/i)
    const listed = await store.listFlats()
    expect(Object.keys(listed[0] ?? {})).toEqual([
      'flatId',
      'wing',
      'flatNumber',
      'occupancyStatus',
      'updatedAt',
    ])
  })
})