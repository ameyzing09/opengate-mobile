import { sortPendingGateEntries } from '@/features/resident/sortPendingGateEntries'
import { canShowLeaveAtGate } from '@/features/resident/pendingGateUiRules'
import type { GateEntry } from '@/core/api/gateSchemas'

function mockEntry(id: string, entryType: GateEntry['entryType']): GateEntry {
  return {
    id,
    clientIdempotencyKey: id,
    flatId: 'f1',
    flatNumber: '1204',
    wing: 'B',
    entryType,
    status: 'PENDING',
    hasPhoto: false,
    isHighPriority: entryType === 'CHILD_EXIT',
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
    deliveryPartner: entryType === 'DELIVERY' ? 'AMAZON' : undefined,
  }
}

describe('PendingGateSpotlight', () => {
  it('prioritizes CHILD_EXIT in pending ordering', () => {
    const sorted = sortPendingGateEntries([mockEntry('d', 'DELIVERY'), mockEntry('c', 'CHILD_EXIT')])
    expect(sorted[0]?.entryType).toBe('CHILD_EXIT')
  })

  it('allows leave at gate only for DELIVERY', () => {
    expect(canShowLeaveAtGate('DELIVERY')).toBe(true)
    expect(canShowLeaveAtGate('VISITOR')).toBe(false)
    expect(canShowLeaveAtGate('CHILD_EXIT')).toBe(false)
    expect(canShowLeaveAtGate('DAILY_HELP')).toBe(false)
  })
})