import { useState } from 'react'
import { View } from 'react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { PendingGateSpotlight } from '@/design-system/primitives/PendingGateSpotlight'
import { HomeStatusCard } from '@/features/resident/HomeStatusCard'
import { VisitorPhotoSheet } from '@/features/resident/VisitorPhotoSheet'
import { useResidentGateFeed } from '@/features/resident/useResidentGateFeed'
import { useServices } from '@/providers/ServicesProvider'

type Props = {
  active: boolean
  onViewAll: () => void
}

export function ResidentHomeTab({ active, onViewAll }: Props) {
  const { gate } = useServices()
  const { pending, entries, refresh } = useResidentGateFeed(active)
  const [index, setIndex] = useState(0)
  const [slideReset, setSlideReset] = useState(0)
  const [approveOk, setApproveOk] = useState(false)
  const [photoEntry, setPhotoEntry] = useState<string | null>(null)

  const current = pending[index] ?? pending[0]
  const recentToday = entries.filter((e) => e.status !== 'PENDING').length

  const decide = async (entry: GateEntry | undefined, status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE') => {
    if (!entry) return
    await gate.decide(entry.id, status)
    setApproveOk(status === 'APPROVED')
    setSlideReset((k) => k + 1)
    await refresh()
  }

  return (
    <View>
      <PendingGateSpotlight
        entries={pending}
        index={Math.min(index, Math.max(pending.length - 1, 0))}
        onIndexChange={setIndex}
        onApprove={() => void decide(current, 'APPROVED')}
        onDeny={() => void decide(current, 'DENIED')}
        onLeaveAtGate={
          current?.entryType === 'DELIVERY' ? () => void decide(current, 'LEAVE_AT_GATE') : undefined
        }
        onViewAll={onViewAll}
        onViewPhoto={current?.hasPhoto ? () => setPhotoEntry(current.id) : undefined}
        slideResetKey={slideReset}
        approveSucceeded={approveOk}
      />
      <HomeStatusCard
        pendingCount={pending.length}
        recentCount={recentToday}
        onPendingPress={onViewAll}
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