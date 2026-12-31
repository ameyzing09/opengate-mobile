import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { Skeleton } from '@/design-system/primitives/Skeleton'

type Props = { label?: string }

export function AppLoadingScreen({ label }: Props) {
  const { tokens } = useTheme()
  const breath = useSharedValue(0)

  useEffect(() => {
    breath.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    )
  }, [breath])

  const emblemStyle = useAnimatedStyle(() => ({
    opacity: 0.7 + breath.value * 0.25,
    transform: [{ scale: 0.98 + breath.value * 0.04 }],
  }))

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[tokens.canvasMint, tokens.bgCanvas, tokens.canvasPeach]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        style={[
          styles.emblem,
          emblemStyle,
          { backgroundColor: tokens.bgGlass, borderColor: tokens.borderSubtle },
        ]}
      >
        <Text style={[styles.logo, { color: tokens.accent, fontFamily: fontFamilies.bold }]}>OG</Text>
      </Animated.View>
      <View style={styles.bars}>
        <Skeleton height={10} width="40%" />
        <Skeleton height={10} width="28%" />
      </View>
      {label ? (
        <Text style={[styles.caption, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
          {label}
        </Text>
      ) : null}
      <Text accessibilityRole="text" style={styles.srOnly}>
        Loading
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  emblem: {
    width: 88,
    height: 88,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { fontSize: 28 },
  bars: { width: 200, gap: 10, alignItems: 'center' },
  caption: { fontSize: 14 },
  srOnly: { position: 'absolute', width: 1, height: 1, opacity: 0 },
})