import * as SQLite from 'expo-sqlite'
import type { ICachedFlatsStore, CachedFlatRow } from '@/core/interfaces/ICachedFlatsStore'
import type {
  IOfflineQueueStore,
  OfflineGateEnqueueInput,
  OfflineGateQueueRow,
} from '@/core/interfaces/IOfflineQueueStore'

const DB_NAME = 'opengate_offline.db'

const CREATE_FLATS = `CREATE TABLE IF NOT EXISTS cached_flats (
  flat_id TEXT PRIMARY KEY NOT NULL,
  wing TEXT NOT NULL,
  flat_number TEXT NOT NULL,
  occupancy_status TEXT NOT NULL,
  updated_at TEXT NOT NULL
);`

const CREATE_QUEUE = `CREATE TABLE IF NOT EXISTS offline_gate_queue (
  id TEXT PRIMARY KEY NOT NULL,
  client_idempotency_key TEXT UNIQUE NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT
);`

export class SqliteOfflineStore implements ICachedFlatsStore, IOfflineQueueStore {
  private dbReady: Promise<SQLite.SQLiteDatabase> | null = null

  private openDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.dbReady) {
      this.dbReady = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
        await db.execAsync(`${CREATE_FLATS}\n${CREATE_QUEUE}`)
        return db
      })
    }
    return this.dbReady
  }

  async upsertFlats(rows: CachedFlatRow[]): Promise<void> {
    const db = await this.openDb()
    await db.withTransactionAsync(async () => {
      for (const row of rows) {
        await db.runAsync(
          `INSERT INTO cached_flats (flat_id, wing, flat_number, occupancy_status, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(flat_id) DO UPDATE SET
             wing = excluded.wing,
             flat_number = excluded.flat_number,
             occupancy_status = excluded.occupancy_status,
             updated_at = excluded.updated_at`,
          row.flatId,
          row.wing,
          row.flatNumber,
          row.occupancyStatus,
          row.updatedAt,
        )
      }
    })
  }

  async listFlats(): Promise<CachedFlatRow[]> {
    const db = await this.openDb()
    const rows = await db.getAllAsync<{
      flat_id: string
      wing: string
      flat_number: string
      occupancy_status: string
      updated_at: string
    }>('SELECT flat_id, wing, flat_number, occupancy_status, updated_at FROM cached_flats')
    return rows.map((row) => ({
      flatId: row.flat_id,
      wing: row.wing,
      flatNumber: row.flat_number,
      occupancyStatus: row.occupancy_status,
      updatedAt: row.updated_at,
    }))
  }

  async clearFlats(): Promise<void> {
    const db = await this.openDb()
    await db.runAsync('DELETE FROM cached_flats')
  }

  async enqueue(item: OfflineGateEnqueueInput): Promise<void> {
    const db = await this.openDb()
    await db.runAsync(
      `INSERT INTO offline_gate_queue (id, client_idempotency_key, payload_json, created_at, retry_count)
       VALUES (?, ?, ?, ?, 0)`,
      item.id,
      item.clientIdempotencyKey,
      item.payloadJson,
      item.createdAt,
    )
  }

  async listPending(): Promise<OfflineGateQueueRow[]> {
    const db = await this.openDb()
    const rows = await db.getAllAsync<{
      id: string
      client_idempotency_key: string
      payload_json: string
      created_at: string
      retry_count: number
      last_error: string | null
    }>(
      `SELECT id, client_idempotency_key, payload_json, created_at, retry_count, last_error
       FROM offline_gate_queue ORDER BY created_at ASC`,
    )
    return rows.map((row) => ({
      id: row.id,
      clientIdempotencyKey: row.client_idempotency_key,
      payloadJson: row.payload_json,
      createdAt: row.created_at,
      retryCount: row.retry_count,
      lastError: row.last_error,
    }))
  }

  async countPending(): Promise<number> {
    const db = await this.openDb()
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM offline_gate_queue',
    )
    return row?.count ?? 0
  }

  async markError(clientIdempotencyKey: string, message: string): Promise<void> {
    const db = await this.openDb()
    await db.runAsync(
      `UPDATE offline_gate_queue
       SET retry_count = retry_count + 1, last_error = ?
       WHERE client_idempotency_key = ?`,
      message,
      clientIdempotencyKey,
    )
  }

  async removeByKeys(clientIdempotencyKeys: string[]): Promise<void> {
    if (clientIdempotencyKeys.length === 0) {
      return
    }
    const db = await this.openDb()
    const placeholders = clientIdempotencyKeys.map(() => '?').join(', ')
    await db.runAsync(
      `DELETE FROM offline_gate_queue WHERE client_idempotency_key IN (${placeholders})`,
      ...clientIdempotencyKeys,
    )
  }
}