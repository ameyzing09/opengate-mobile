import { useEffect } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = { height?: number; width?: number | `${number}%`; style?: ViewStyle; radius?: number }

export function Skeleton({ height = 14, width = '100%', style, radius = 12 }: Props) {
  const { tokens } = useTheme()
  const phase = useSharedValue(0)

  useEffect(() => {
    phase.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    )
  }, [phase])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.45 + phase.value * 0.35,
  }))

  return (
    <Animated.View
      style={[
        styles.base,
        animatedStyle,
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: tokens.bgShimmer,
        },
        style,
      ]}
    />
  )
}

export function SkeletonRow() {
  return (
    <View style={styles.row}>
      <Skeleton height={40} width={40} radius={20} />
      <View style={styles.col}>
        <Skeleton height={12} width="70%" />
        <Skeleton height={10} width="45%" />
      </View>
    </View>
  )
}

export function SkeletonCard() {
  const { tokens } = useTheme()
  return (
    <View style={[styles.card, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }]}>
      <Skeleton height={120} radius={tokens.radiusCard} />
      <Skeleton height={14} width="80%" />
      <Skeleton height={12} width="55%" />
    </View>
  )
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <View accessibilityRole="progressbar" style={styles.list}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  col: { flex: 1, gap: 8 },
  card: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
  },
  list: { gap: 16 },
})