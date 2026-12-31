import type { GateEntry } from '@/core/api/gateSchemas'

export function sortPendingGateEntries(entries: GateEntry[]): GateEntry[] {
  return [...entries].sort((a, b) => {
    if (a.entryType === 'CHILD_EXIT' && b.entryType !== 'CHILD_EXIT') {
      return -1
    }
    if (b.entryType === 'CHILD_EXIT' && a.entryType !== 'CHILD_EXIT') {
      return 1
    }
    return b.createdAt.localeCompare(a.createdAt)
  })
}