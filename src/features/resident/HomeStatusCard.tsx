import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ProgressRing } from '@/design-system/primitives/ProgressRing'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { HomeQuickActionsBento } from '@/features/resident/HomeQuickActionsBento'
import type { ReactNode } from 'react'

type Props = {
  pendingCount: number
  handledTodayCount: number
  ringProgress: number
  onPendingPress?: () => void
  onGateAlerts: () => void
  onGuestPasses: () => void
  onCommunity: () => void
  onAccountTheme: () => void
  quickActions?: ReactNode
}

export function HomeStatusCard({
  pendingCount,
  handledTodayCount,
  ringProgress,
  onPendingPress,
  onGateAlerts,
  onGuestPasses,
  onCommunity,
  onAccountTheme,
  quickActions,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()

  return (
    <SurfaceCard>
      <View style={[styles.row, { gap: tokens.spaceSectionGap }]}>
        <ProgressRing progress={ringProgress} />
        <View style={[styles.col, { gap: tokens.spaceControlGap }]}>
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.medium }}>
            {t('home.statusRing')}
          </Text>
          <Pressable onPress={onPendingPress} style={styles.kpi}>
            <Text style={[styles.kpiValue, tabularNums, { fontFamily: fontFamilies.semiBold }]}>
              {pendingCount}
            </Text>
            <Text style={{ color: tokens.textMuted }}>{t('home.cardAlerts')}</Text>
          </Pressable>
          <View style={styles.kpi}>
            <Text style={[styles.kpiValue, tabularNums, { fontFamily: fontFamilies.semiBold }]}>
              {handledTodayCount}
            </Text>
            <Text style={{ color: tokens.textMuted }}>{t('mobile.resident.recentToday')}</Text>
          </View>
        </View>
      </View>
      {quickActions ?? (
        <HomeQuickActionsBento
          onGateAlerts={onGateAlerts}
          onGuestPasses={onGuestPasses}
          onCommunity={onCommunity}
          onAccountTheme={onAccountTheme}
        />
      )}
    </SurfaceCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1 },
  kpi: { gap: 2 },
  kpiValue: { fontSize: 20 },
})