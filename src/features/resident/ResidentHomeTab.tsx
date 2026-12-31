import { useMemo, useState } from 'react'
import { View } from 'react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { PendingGateSpotlight } from '@/design-system/primitives/PendingGateSpotlight'
import { HomeStatusCard } from '@/features/resident/HomeStatusCard'
import { VisitorPhotoSheet } from '@/features/resident/VisitorPhotoSheet'
import { gateTodayProgress } from '@/features/resident/gateEntryTodayStats'
import { useServices } from '@/providers/ServicesProvider'

type Props = {
  pendingEntries: GateEntry[]
  allEntries: GateEntry[]
  onViewAll: () => void
  onGuestPasses: () => void
  onCommunity: () => void
  onAccountTheme: () => void
  decide: (entryId: string, status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE') => Promise<GateEntry>
  sheenToken: number
}

export function ResidentHomeTab({
  pendingEntries,
  allEntries,
  onViewAll,
  onGuestPasses,
  onCommunity,
  onAccountTheme,
  decide,
  sheenToken,
}: Props) {
  const { gate } = useServices()
  const [index, setIndex] = useState(0)
  const [approveOkById, setApproveOkById] = useState<Record<string, boolean>>({})
  const [photoEntry, setPhotoEntry] = useState<string | null>(null)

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
    <View>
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
        onViewPhoto={current?.hasPhoto ? () => setPhotoEntry(current.id) : undefined}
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
        onAccountTheme={onAccountTheme}
      />
      <VisitorPhotoSheet
        open={Boolean(photoEntry)}
        entryId={photoEntry}
        onClose={() => setPhotoEntry(null)}
        loadPhoto={(id) => gate.fetchEntryPhotoUri(id)}
        evictPhoto={(id) => gate.evictPhoto(id)}
      />
    </View>
  )
}