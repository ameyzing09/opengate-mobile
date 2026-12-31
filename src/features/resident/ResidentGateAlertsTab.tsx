import { useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { GateEntryListCard } from '@/features/shared/GateEntryListCard'
import { PendingGateSpotlight } from '@/design-system/primitives/PendingGateSpotlight'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { VisitorPhotoSheet } from '@/features/resident/VisitorPhotoSheet'
import { useResidentGateFeed } from '@/features/resident/useResidentGateFeed'
import { useServices } from '@/providers/ServicesProvider'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = { active: boolean }

export function ResidentGateAlertsTab({ active }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { gate } = useServices()
  const { entries, pending, loading, error, refresh } = useResidentGateFeed(active)
  const [refreshing, setRefreshing] = useState(false)
  const [index, setIndex] = useState(0)
  const [photoEntry, setPhotoEntry] = useState<string | null>(null)
  const current = pending[index]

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
      contentContainerStyle={styles.list}
    >
      {pending.length > 0 ? (
        <PendingGateSpotlight
          entries={pending}
          index={index}
          onIndexChange={setIndex}
          onApprove={() => current && void gate.decide(current.id, 'APPROVED').then(() => refresh())}
          onDeny={() => current && void gate.decide(current.id, 'DENIED').then(() => refresh())}
          onLeaveAtGate={
            current?.entryType === 'DELIVERY'
              ? () => current && void gate.decide(current.id, 'LEAVE_AT_GATE').then(() => refresh())
              : undefined
          }
          onViewPhoto={current?.hasPhoto ? () => setPhotoEntry(current.id) : undefined}
        />
      ) : (
        <Text style={{ color: tokens.textMuted }}>{t('resident.alertsEmpty')}</Text>
      )}
      {entries
        .filter((e) => e.status !== 'PENDING')
        .map((entry) => (
          <GateEntryListCard key={entry.clientIdempotencyKey} entry={entry} />
        ))}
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
  list: { gap: 12, paddingBottom: 24 },
  center: { gap: 12 },
})