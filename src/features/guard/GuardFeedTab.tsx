import { useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { GateEntryListCard } from '@/features/shared/GateEntryListCard'
import { useGuardLiveFeed } from '@/features/guard/useGuardLiveFeed'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = { active: boolean; refreshNonce?: number }

export function GuardFeedTab({ active, refreshNonce = 0 }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { entries, loading, error, refresh } = useGuardLiveFeed(active, refreshNonce)
  const [refreshing, setRefreshing] = useState(false)

  if (loading) {
    return <SkeletonList count={6} />
  }
  if (error) {
    return (
      <View accessibilityRole="alert" style={styles.center}>
        <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>{error}</Text>
        <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
      </View>
    )
  }
  if (entries.length === 0) {
    return (
      <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>{t('gate.feedEmpty')}</Text>
    )
  }

  return (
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
      {entries.map((entry) => (
        <GateEntryListCard key={entry.clientIdempotencyKey} entry={entry} />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  list: { gap: 12, paddingBottom: 24 },
  center: { gap: 12, alignItems: 'flex-start' },
})