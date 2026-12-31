import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Bell, Ticket, Users, UserRound, type LucideIcon } from 'lucide-react-native'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import type { IconBadgeTone } from '@/design-system/tokens'

type TileProps = {
  label: string
  icon: LucideIcon
  tone: IconBadgeTone
  onPress: () => void
}

type Props = {
  onGateAlerts: () => void
  onGuestPasses: () => void
  onCommunity: () => void
  onAccountTheme: () => void
}

function QuickActionTile({ label, icon, tone, onPress }: TileProps) {
  const { tokens } = useTheme()
  return (
    <View style={styles.cell}>
      <SurfaceCard onPress={onPress} style={[styles.tile, { gap: tokens.spaceChipGap }]}>
        <IconBadge icon={icon} tone={tone} size="sm" />
        <Text
          numberOfLines={2}
          style={[
            styles.label,
            { color: tokens.textPrimary, fontFamily: fontFamilies.medium, flexShrink: 1 },
          ]}
        >
          {label}
        </Text>
      </SurfaceCard>
    </View>
  )
}

export function HomeQuickActionsBento({
  onGateAlerts,
  onGuestPasses,
  onCommunity,
  onAccountTheme,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()

  const rowOne = [
    {
      key: 'alerts',
      label: t('resident.quickActions.gateAlerts'),
      icon: Bell,
      tone: 'peach' as const,
      onPress: onGateAlerts,
    },
    {
      key: 'passes',
      label: t('resident.quickActions.guestPasses'),
      icon: Ticket,
      tone: 'teal' as const,
      onPress: onGuestPasses,
    },
  ]
  const rowTwo = [
    {
      key: 'community',
      label: t('resident.quickActions.community'),
      icon: Users,
      tone: 'sky' as const,
      onPress: onCommunity,
    },
    {
      key: 'account',
      label: t('resident.quickActions.accountTheme'),
      icon: UserRound,
      tone: 'amber' as const,
      onPress: onAccountTheme,
    },
  ]

  return (
    <View
      testID="home-quick-actions-grid"
      style={[styles.grid, { marginTop: tokens.spaceSectionGap, gap: tokens.spaceControlGap }]}
    >
      <View testID="home-quick-actions-row" style={[styles.row, { gap: tokens.spaceControlGap }]}>
        {rowOne.map(({ key, ...tile }) => (
          <QuickActionTile key={key} {...tile} />
        ))}
      </View>
      <View testID="home-quick-actions-row" style={[styles.row, { gap: tokens.spaceControlGap }]}>
        {rowTwo.map(({ key, ...tile }) => (
          <QuickActionTile key={key} {...tile} />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { width: '100%' },
  row: { flexDirection: 'row', width: '100%' },
  cell: { flex: 1, minWidth: 0 },
  tile: { alignItems: 'flex-start', alignSelf: 'stretch' },
  label: { fontSize: 14 },
})