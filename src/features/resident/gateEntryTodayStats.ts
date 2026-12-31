import type { GateEntry } from '@/core/api/gateSchemas'
import { isSameLocalDay } from '@/features/resident/gateEntryLocalDay'

export function gateTodayProgress(entries: GateEntry[], pendingEntries: GateEntry[]) {
  const todayPending = pendingEntries.filter((entry) => isSameLocalDay(entry.createdAt))
  const todayDecided = entries.filter(
    (entry) =>
      entry.status !== 'PENDING' && isSameLocalDay(entry.decidedAt ?? entry.createdAt),
  )
  const pendingCount = todayPending.length
  const decidedCount = todayDecided.length
  const total = pendingCount + decidedCount
  const progress = pendingCount === 0 ? 1 : total === 0 ? 0 : decidedCount / total
  return { pendingCount, decidedCount, progress }
}