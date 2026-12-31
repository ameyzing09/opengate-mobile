import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Bell, Shield } from 'lucide-react-native'
import { ProgressRing } from '@/design-system/primitives/ProgressRing'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  pendingCount: number
  recentCount: number
  onPendingPress?: () => void
}

export function HomeStatusCard({ pendingCount, recentCount, onPendingPress }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const total = Math.max(pendingCount + recentCount, 1)
  const handled = recentCount / total

  return (
    <SurfaceCard>
      <View style={styles.row}>
        <ProgressRing progress={handled} />
        <View style={styles.col}>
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
              {recentCount}
            </Text>
            <Text style={{ color: tokens.textMuted }}>{t('mobile.resident.recentToday')}</Text>
          </View>
        </View>
      </View>
      <View style={styles.grid}>
        <IconBadge icon={Shield} tone="teal" />
        <IconBadge icon={Bell} tone="peach" />
        <IconBadge icon={Shield} tone="sky" />
        <IconBadge icon={Bell} tone="amber" />
      </View>
    </SurfaceCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  col: { flex: 1, gap: 8 },
  kpi: { gap: 2 },
  kpiValue: { fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
})