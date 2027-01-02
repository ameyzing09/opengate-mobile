import { Text, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { Badge } from '@/design-system/primitives/Badge'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, type IconBadgeTone } from '@/design-system/tokens'

type Props = {
  title: string
  subtitle: string
  icon: LucideIcon
  tone: IconBadgeTone
  badge?: string
  onPress?: () => void
}

export function CommunityHubCard({
  title,
  subtitle,
  icon,
  tone,
  badge,
  onPress,
}: Props) {
  const { tokens } = useTheme()
  return (
    <SurfaceCard onPress={onPress}>
      <Stack gap="control">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.spaceControlGap }}>
          <IconBadge icon={icon} tone={tone} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
              {title}
            </Text>
            <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
              {subtitle}
            </Text>
          </View>
        </View>
        {badge ? <Badge label={badge} tone="accent" /> : null}
      </Stack>
    </SurfaceCard>
  )
}
