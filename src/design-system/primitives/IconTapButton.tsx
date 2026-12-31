import { Pressable, StyleSheet, type ViewStyle } from 'react-native'
import type { ReactNode } from 'react'
import { useTheme } from '@/design-system/ThemeProvider'
import { hapticLight } from '@/design-system/motion'

type Props = {
  children: ReactNode
  onPress?: () => void
  accessibilityLabel: string
  variant?: 'circle' | 'pill'
  style?: ViewStyle
}

export function IconTapButton({
  children,
  onPress,
  accessibilityLabel,
  variant = 'circle',
  style,
}: Props) {
  const { tokens } = useTheme()
  const size = tokens.touchTarget

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={12}
      onPress={() => {
        void hapticLight()
        onPress?.()
      }}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          minWidth: size,
          minHeight: size,
          borderRadius: variant === 'circle' ? size / 2 : 9999,
          backgroundColor: tokens.bgControl,
          borderColor: tokens.borderSubtle,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
})