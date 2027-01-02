import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

type Props = { label: string; tone?: BadgeTone }

export function Badge({ label, tone = 'neutral' }: Props) {
  const { tokens } = useTheme()
  const palette = badgePalette(tokens, tone)

  return (
    <View style={[styles.wrap, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <Text style={[styles.text, tabularNums, { color: palette.fg }]}>{label}</Text>
    </View>
  )
}

function badgePalette(
  tokens: ReturnType<typeof useTheme>['tokens'],
  tone: BadgeTone,
) {
  const mix = (color: string, alpha: number) =>
    tone === 'neutral'
      ? tokens.bgElevated
      : `${color}${Math.round(alpha * 255)
          .toString(16)
          .padStart(2, '0')}`

  switch (tone) {
    case 'accent':
      return { bg: `${tokens.accent}22`, fg: tokens.accent, border: `${tokens.accent}33` }
    case 'success':
      return { bg: `${tokens.success}22`, fg: tokens.success, border: `${tokens.success}33` }
    case 'warning':
      return { bg: `${tokens.warning}22`, fg: tokens.warning, border: `${tokens.warning}33` }
    case 'danger':
      return { bg: `${tokens.danger}22`, fg: tokens.danger, border: `${tokens.danger}33` }
    default:
      return {
        bg: mix(tokens.textPrimary, 0.07),
        fg: tokens.textMuted,
        border: tokens.borderSubtle,
      }
  }
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'flex-start',
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
  },
})