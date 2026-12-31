import type { GateEntry } from '@/core/api/gateSchemas'

export function mergeRecentDecidedEntries(entries: GateEntry[]): GateEntry[] {
  const byId = new Map<string, GateEntry>()
  for (const entry of entries) {
    if (entry.status === 'PENDING') {
      continue
    }
    byId.set(entry.id, entry)
  }
  return [...byId.values()].sort((a, b) => {
    const ta = a.decidedAt ?? a.createdAt
    const tb = b.decidedAt ?? b.createdAt
    return tb.localeCompare(ta)
  })
}