import { useMemo, useState } from 'react'
import { useRouter } from 'expo-router'
import type { GateEntry } from '@/core/api/gateSchemas'
import { PendingGateSpotlight } from '@/design-system/primitives/PendingGateSpotlight'
import { Stack } from '@/design-system/primitives/Stack'
import { HomeStatusCard } from '@/features/resident/HomeStatusCard'
import { DailyHelpTodayCard } from '@/features/resident/DailyHelpTodayCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { gateTodayProgress } from '@/features/resident/gateEntryTodayStats'
import { useTranslation } from 'react-i18next'

type Props = {
  pendingEntries: GateEntry[]
  allEntries: GateEntry[]
  onViewAll: () => void
  onGuestPasses: () => void
  onCommunity: () => void
  onOpenPhoto: (entryId: string) => void
  decide: (entryId: string, status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE') => Promise<GateEntry>
  sheenToken: number
}

export function ResidentHomeTab({
  pendingEntries,
  allEntries,
  onViewAll,
  onGuestPasses,
  onCommunity,
  onOpenPhoto,
  decide,
  sheenToken,
}: Props) {
  const { t } = useTranslation()
  const router = useRouter()
  const [index, setIndex] = useState(0)
  const [approveOkById, setApproveOkById] = useState<Record<string, boolean>>({})

  const spotlightIndex = Math.min(index, Math.max(pendingEntries.length - 1, 0))
  const current = pendingEntries[spotlightIndex]
  const { pendingCount, decidedCount, progress } = useMemo(
    () => gateTodayProgress(allEntries, pendingEntries),
    [allEntries, pendingEntries],
  )

  const runDecide = async (entry: GateEntry | undefined, status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE') => {
    if (!entry) return
    await decide(entry.id, status)
    setApproveOkById((prev) => ({ ...prev, [entry.id]: status === 'APPROVED' }))
  }

  return (
    <Stack gap="section">
      <PendingGateSpotlight
        entries={pendingEntries}
        index={spotlightIndex}
        onIndexChange={setIndex}
        onApprove={() => void runDecide(current, 'APPROVED')}
        onDeny={() => void runDecide(current, 'DENIED')}
        onLeaveAtGate={
          current?.entryType === 'DELIVERY' ? () => void runDecide(current, 'LEAVE_AT_GATE') : undefined
        }
        onViewAll={onViewAll}
        onViewPhoto={current?.hasPhoto ? () => onOpenPhoto(current.id) : undefined}
        approveSucceeded={current ? (approveOkById[current.id] ?? false) : false}
        sheenToken={sheenToken}
      />
      <HomeStatusCard
        pendingCount={pendingCount}
        handledTodayCount={decidedCount}
        ringProgress={progress}
        onPendingPress={onViewAll}
        onGateAlerts={onViewAll}
        onGuestPasses={onGuestPasses}
        onCommunity={onCommunity}
        onAccountTheme={() => router.push('/account')}
      />
      <DailyHelpTodayCard />
      <TactileButton
        variant="ghost"
        label={t('vehicles.myFlatCta')}
        onPress={() => router.push('/(resident)/vehicles')}
      />
    </Stack>
  )
}
