import { mergeRecentDecidedEntries } from '@/features/resident/mergeRecentDecidedEntries'
import type { GateEntry } from '@/core/api/gateSchemas'

function entry(id: string, status: GateEntry['status'], decidedAt?: string): GateEntry {
  return {
    id,
    clientIdempotencyKey: id,
    flatId: 'f1',
    entryType: 'VISITOR',
    status,
    hasPhoto: false,
    isHighPriority: false,
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T08:00:00.000Z',
    createdAt: '2026-01-01T08:00:00.000Z',
    decidedAt,
  }
}

describe('mergeRecentDecidedEntries', () => {
  it('dedupes by id and sorts newest decided first', () => {
    const rows = mergeRecentDecidedEntries([
      entry('a', 'APPROVED', '2026-01-01T12:00:00.000Z'),
      entry('b', 'PENDING'),
      entry('a', 'DENIED', '2026-01-01T14:00:00.000Z'),
      entry('c', 'DENIED', '2026-01-01T10:00:00.000Z'),
    ])
    expect(rows.map((row) => row.id)).toEqual(['a', 'c'])
    expect(rows[0]?.status).toBe('DENIED')
  })
})