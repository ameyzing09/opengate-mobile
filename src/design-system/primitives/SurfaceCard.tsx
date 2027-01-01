import { Pressable, StyleSheet, View, type ViewProps } from 'react-native'
import type { ReactNode } from 'react'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = ViewProps & {
  children: ReactNode
  onPress?: () => void
  padded?: boolean
}

export function SurfaceCard({
  children,
  onPress,
  padded = true,
  style,
  ...rest
}: Props) {
  const { tokens } = useTheme()
  const inner = (
    <View
      style={[
        styles.card,
        {
          borderRadius: tokens.radiusCard,
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.edgeHighlight,
          padding: padded ? tokens.spaceSectionGap : 0,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  )

  if (!onPress) return inner

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      {inner}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
})