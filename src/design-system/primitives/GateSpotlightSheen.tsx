import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = { urgent: boolean; playToken: number }

export function GateSpotlightSheen({ urgent, playToken }: Props) {
  const { tokens } = useTheme()
  const reducedMotion = useReducedMotion()
  const sweep = useSharedValue(-1)
  const accent = urgent ? tokens.danger : tokens.accent

  useEffect(() => {
    if (reducedMotion) {
      sweep.value = -1
      return
    }
    sweep.value = -1
    sweep.value = withRepeat(withTiming(1.2, { duration: 1400 }), 2, false)
  }, [playToken, reducedMotion, sweep])

  const sheenStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 0 : 0.55,
    transform: [{ translateX: sweep.value * 120 }],
  }))

  return (
    <View style={[styles.strip, { backgroundColor: `${accent}33` }]}>
      {!reducedMotion ? (
        <Animated.View style={[styles.sheen, { backgroundColor: `${accent}88` }, sheenStyle]} />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  strip: { height: 4, borderRadius: 4, marginBottom: 10, overflow: 'hidden' },
  sheen: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 64, opacity: 0.5 },
})