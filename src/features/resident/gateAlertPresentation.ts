import type { TFunction } from 'i18next'
import type { LucideIcon } from 'lucide-react-native'
import { ShieldAlert, Truck, User, UserCheck } from 'lucide-react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import type { IconBadgeTone } from '@/design-system/tokens'
import { tabularNums } from '@/design-system/tokens'

type EntryVisual = {
  icon: LucideIcon
  tone: IconBadgeTone
  urgent: boolean
}

export function gateEntryVisual(entryType: GateEntry['entryType']): EntryVisual {
  switch (entryType) {
    case 'CHILD_EXIT':
      return { icon: ShieldAlert, tone: 'rose', urgent: true }
    case 'DELIVERY':
      return { icon: Truck, tone: 'peach', urgent: false }
    case 'DAILY_HELP':
      return { icon: UserCheck, tone: 'sky', urgent: false }
    default:
      return { icon: User, tone: 'teal', urgent: false }
  }
}

export function gateSpotlightTitleKey(entryType: GateEntry['entryType']): string {
  if (entryType === 'CHILD_EXIT') {
    return 'resident.childSecurityAlert'
  }
  if (entryType === 'DELIVERY') {
    return 'resident.deliveryAtGate'
  }
  if (entryType === 'VISITOR') {
    return 'resident.visitorAtGate'
  }
  return 'resident.actionNeededAtGate'
}

export function gateEntryFlatLabel(entry: GateEntry): string {
  return [entry.wing, entry.flatNumber].filter(Boolean).join('-')
}

export function formatGateEntryTime(iso: string, locale?: string): string {
  return new Date(iso).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function formatGateAlertSubtitle(entry: GateEntry, t: TFunction): string {
  const name = entry.visitorName ?? t(`entryType.${entry.entryType}`)
  if (entry.deliveryPartner) {
    return `${name} · ${t(`delivery.${entry.deliveryPartner}`)}`
  }
  return name
}

export const gateMetaTabular = tabularNums