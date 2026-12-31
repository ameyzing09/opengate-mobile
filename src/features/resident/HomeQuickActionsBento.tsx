import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Bell, Ticket, Users, UserRound } from 'lucide-react-native'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  onGateAlerts: () => void
  onGuestPasses: () => void
  onCommunity: () => void
  onAccountTheme: () => void
}

export function HomeQuickActionsBento({
  onGateAlerts,
  onGuestPasses,
  onCommunity,
  onAccountTheme,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const tiles = [
    { key: 'alerts', label: t('resident.quickActions.gateAlerts'), icon: Bell, tone: 'peach' as const, onPress: onGateAlerts },
    { key: 'passes', label: t('resident.quickActions.guestPasses'), icon: Ticket, tone: 'teal' as const, onPress: onGuestPasses },
    { key: 'community', label: t('resident.quickActions.community'), icon: Users, tone: 'sky' as const, onPress: onCommunity },
    {
      key: 'account',
      label: t('resident.quickActions.accountTheme'),
      icon: UserRound,
      tone: 'amber' as const,
      onPress: onAccountTheme,
    },
  ]

  return (
    <View style={styles.grid}>
      {tiles.map((tile) => (
        <SurfaceCard key={tile.key} onPress={tile.onPress} style={styles.tile}>
          <IconBadge icon={tile.icon} tone={tile.tone} size="sm" />
          <Text style={[styles.label, { color: tokens.textPrimary, fontFamily: fontFamilies.medium }]}>
            {tile.label}
          </Text>
        </SurfaceCard>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  tile: { width: '47%', flexGrow: 1, gap: 10, minHeight: 88 },
  label: { fontSize: 14 },
})