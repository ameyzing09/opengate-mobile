import { StyleSheet, Text, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, type IconBadgeTone } from '@/design-system/tokens'

type Size = 'sm' | 'md'
type Tone = IconBadgeTone

type Props = {
  icon: LucideIcon
  label?: string
  tone?: Tone
  size?: Size
}

export function IconBadge({ icon: Icon, label, tone = 'teal', size = 'md' }: Props) {
  const { tokens } = useTheme()
  const dim = size === 'sm' ? 32 : 40
  const iconSize = size === 'sm' ? 16 : 20
  const palette =
    tone === 'neutral'
      ? { bg: tokens.bgElevated, fg: tokens.textMuted }
      : tokens.iconBadge[tone]

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconWrap,
          {
            width: dim,
            height: dim,
            borderRadius: dim / 2,
            backgroundColor: palette.bg,
          },
        ]}
      >
        <Icon size={iconSize} color={palette.fg} />
      </View>
      {label ? (
        <Text style={[styles.label, { color: tokens.textPrimary }]}>{label}</Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fontFamilies.medium, fontSize: 14 },
})