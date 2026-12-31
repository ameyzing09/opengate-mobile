import type { GateEntry } from '@/core/api/gateSchemas'

export function canShowLeaveAtGate(entryType: GateEntry['entryType']): boolean {
  return entryType === 'DELIVERY'
}