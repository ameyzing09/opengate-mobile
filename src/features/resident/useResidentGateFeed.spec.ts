import { mergeGateEntries } from '@/core/gate/mergeGateEntries'
import type { GateEntry } from '@/core/api/gateSchemas'

function pending(id: string): GateEntry {
  return {
    id,
    clientIdempotencyKey: id,
    flatId: 'f1',
    entryType: 'VISITOR',
    status: 'PENDING',
    visitorName: `Guest ${id}`,
    hasPhoto: false,
    isHighPriority: false,
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
  }
}

describe('useResidentGateFeed refresh merge', () => {
  it('keeps live SSE pending rows when refresh returns an empty list', () => {
    const live = pending('live-1')
    const merged = mergeGateEntries([live], [])
    expect(merged.some((row) => row.id === 'live-1' && row.status === 'PENDING')).toBe(true)
  })

  it('applies server rows over local duplicates after refresh', () => {
    const local = pending('dec-1')
    const serverApproved: GateEntry = {
      ...local,
      status: 'APPROVED',
      decidedAt: '2026-01-01T11:00:00.000Z',
    }
    const merged = mergeGateEntries([local], [serverApproved])
    expect(merged).toHaveLength(1)
    expect(merged[0]?.status).toBe('APPROVED')
  })
})