import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ReactNode } from 'react'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { hapticLight } from '@/design-system/motion'

type Variant = 'primary' | 'ghost'

type Props = {
  label: string
  onPress?: () => void
  variant?: Variant
  loading?: boolean
  disabled?: boolean
  icon?: ReactNode
  accessibilityLabel?: string
}

export function TactileButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  accessibilityLabel,
}: Props) {
  const { tokens } = useTheme()
  const isPrimary = variant === 'primary'
  const busy = loading || disabled

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={busy}
      onPress={() => {
        void hapticLight()
        onPress?.()
      }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: tokens.touchTarget,
          backgroundColor: isPrimary ? tokens.accent : tokens.bgControl,
          borderColor: tokens.borderSubtle,
          opacity: busy ? 0.5 : 1,
          transform: [{ scale: pressed && !busy ? 0.97 : 1 }],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? tokens.textOnAccent : tokens.accent} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text
            style={[
              styles.label,
              { color: isPrimary ? tokens.textOnAccent : tokens.textPrimary },
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 15,
  },
})