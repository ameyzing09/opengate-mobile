import { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { GateEntry } from '@/core/api/gateSchemas'
import { GatePendingAlertCard } from '@/features/resident/GatePendingAlertCard'
import { GateDecidedActivityCard } from '@/features/resident/GateDecidedActivityCard'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { VisitorPhotoSheet } from '@/features/resident/VisitorPhotoSheet'
import { useServices } from '@/providers/ServicesProvider'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  pendingEntries: GateEntry[]
  recentDecidedEntries: GateEntry[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  decide: (entryId: string, status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE') => Promise<GateEntry>
}

export function ResidentGateAlertsTab({
  pendingEntries,
  recentDecidedEntries,
  loading,
  error,
  refresh,
  decide,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { gate } = useServices()
  const [refreshing, setRefreshing] = useState(false)
  const [photoEntry, setPhotoEntry] = useState<string | null>(null)
  const [slideResetById, setSlideResetById] = useState<Record<string, number>>({})
  const [approveOkById, setApproveOkById] = useState<Record<string, boolean>>({})

  const runDecide = useCallback(
    async (entry: GateEntry, status: 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE') => {
      await decide(entry.id, status)
      setApproveOkById((prev) => ({ ...prev, [entry.id]: status === 'APPROVED' }))
      setSlideResetById((prev) => ({ ...prev, [entry.id]: (prev[entry.id] ?? 0) + 1 }))
    },
    [decide],
  )

  if (loading) return <SkeletonList count={5} />
  if (error) {
    return (
      <View accessibilityRole="alert" style={styles.center}>
        <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>{error}</Text>
        <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
      </View>
    )
  }

  return (
    <>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              void refresh().finally(() => setRefreshing(false))
            }}
          />
        }
        contentContainerStyle={[styles.list, { gap: tokens.spaceControlGap }]}
      >
        <Text style={[styles.section, { color: tokens.textMuted, fontFamily: fontFamilies.semiBold }]}>
          {t('resident.pendingRequests')}
        </Text>
        {pendingEntries.length > 0 ? (
          pendingEntries.map((entry) => (
            <GatePendingAlertCard
              key={entry.clientIdempotencyKey}
              entry={entry}
              slideResetKey={slideResetById[entry.id] ?? 0}
              approveSucceeded={approveOkById[entry.id] ?? false}
              onApprove={() => void runDecide(entry, 'APPROVED')}
              onDeny={() => void runDecide(entry, 'DENIED')}
              onLeaveAtGate={
                entry.entryType === 'DELIVERY' ? () => void runDecide(entry, 'LEAVE_AT_GATE') : undefined
              }
              onViewPhoto={entry.hasPhoto ? () => setPhotoEntry(entry.id) : undefined}
            />
          ))
        ) : (
          <SurfaceCard>
            <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
              {t('resident.alertsEmpty')}
            </Text>
          </SurfaceCard>
        )}
        {recentDecidedEntries.length > 0 ? (
          <>
            <Text style={[styles.section, { color: tokens.textMuted, fontFamily: fontFamilies.semiBold }]}>
              {t('resident.recentActivity')}
            </Text>
            {recentDecidedEntries.map((entry) => (
              <GateDecidedActivityCard
                key={entry.clientIdempotencyKey}
                entry={entry}
                onViewPhoto={entry.hasPhoto ? () => setPhotoEntry(entry.id) : undefined}
              />
            ))}
          </>
        ) : null}
      </ScrollView>
      <VisitorPhotoSheet
        open={Boolean(photoEntry)}
        entryId={photoEntry}
        onClose={() => setPhotoEntry(null)}
        loadPhoto={(id) => gate.fetchEntryPhotoUri(id)}
        evictPhoto={(id) => gate.evictPhoto(id)}
      />
    </>
  )
}

const styles = StyleSheet.create({
  list: {},
  center: { gap: 12 },
  section: { fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6 },
})