import { useEffect } from 'react'
import { StyleSheet } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = { urgent: boolean }

export function GateLivePulseDot({ urgent }: Props) {
  const { tokens } = useTheme()
  const reducedMotion = useReducedMotion()
  const pulse = useSharedValue(1)
  const color = urgent ? tokens.danger : tokens.accent

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 1
      return
    }
    pulse.value = withRepeat(withTiming(0.35, { duration: 900 }), -1, true)
  }, [pulse, reducedMotion])

  const style = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : pulse.value,
    transform: [{ scale: reducedMotion ? 1 : 0.88 + (1 - pulse.value) * 0.35 }],
  }))

  return (
    <Animated.View
      style={[styles.dot, { backgroundColor: color }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  )
}

const styles = StyleSheet.create({
  dot: { width: 10, height: 10, borderRadius: 5 },
})