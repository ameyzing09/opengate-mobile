import { useEffect, useRef, useState } from 'react'
import { LayoutChangeEvent, StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated'
import { ChevronRight, Loader } from 'lucide-react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import {
  SPRINGS,
  hapticLight,
  hapticMedium,
  hapticSuccess,
} from '@/design-system/motion'

type Tone = 'accent' | 'danger'

type Props = {
  label: string
  tone?: Tone
  loading?: boolean
  disabled?: boolean
  succeeded?: boolean
  requireSlide?: boolean
  resetKey?: string | number
  onTrigger?: () => void
}

const PUCK = 44
const INSET = 4
const NUDGE_PX = 14

export function SlideToSubmitButton({
  label,
  tone = 'accent',
  loading = false,
  disabled = false,
  succeeded = false,
  requireSlide = false,
  resetKey = 0,
  onTrigger,
}: Props) {
  const { tokens } = useTheme()
  const [trackW, setTrackW] = useState(0)
  const maxX = Math.max(0, trackW - PUCK - INSET * 2)
  const x = useSharedValue(0)
  const [committed, setCommitted] = useState(false)
  const prevResetKey = useRef(resetKey)
  const prevSucceeded = useRef(succeeded)

  const puckToneColor = tone === 'accent' ? tokens.accent : tokens.danger

  const canInteract = !disabled && !loading && !succeeded && !committed

  const snapIdle = () => {
    setCommitted(false)
    x.value = withSpring(0, SPRINGS.snappy)
  }

  useEffect(() => {
    const resetKeyChanged = prevResetKey.current !== resetKey
    const succeededDropped = prevSucceeded.current && !succeeded
    prevResetKey.current = resetKey
    prevSucceeded.current = succeeded

    if (resetKeyChanged || (succeededDropped && !loading)) {
      snapIdle()
    }
  }, [resetKey, succeeded, loading, x])

  useEffect(() => {
    if (succeeded && maxX > 0) {
      x.value = withSpring(maxX, SPRINGS.snappy)
    } else if (!succeeded && !loading && maxX > 0 && x.value >= maxX * 0.85) {
      x.value = withSpring(0, SPRINGS.snappy)
    }
  }, [succeeded, loading, maxX, x])

  const trackColor = tone === 'accent' ? tokens.accent : tokens.danger

  const puckStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }))

  const labelStyle = useAnimatedStyle(() => ({
    opacity: maxX > 0 ? 1 - x.value / maxX : 1,
  }))

  const fireTrigger = () => {
    if (committed || disabled || loading || succeeded) return
    setCommitted(true)
    void hapticSuccess()
    onTrigger?.()
  }

  const parkAndTrigger = () => {
    x.value = withSpring(maxX, SPRINGS.snappy)
    fireTrigger()
  }

  const handleTap = () => {
    if (!canInteract) return
    if (requireSlide) {
      void hapticLight()
      x.value = withSequence(
        withSpring(NUDGE_PX, SPRINGS.snappy),
        withSpring(0, SPRINGS.snappy),
      )
      return
    }
    if (maxX <= 0) return
    void hapticMedium()
    x.value = withSpring(maxX, SPRINGS.snappy, (finished) => {
      if (finished) runOnJS(fireTrigger)()
    })
  }

  const panGesture = Gesture.Pan()
    .enabled(canInteract)
    .activeOffsetX(8)
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      x.value = Math.min(Math.max(0, e.translationX), maxX)
    })
    .onEnd(() => {
      if (maxX > 0 && x.value >= maxX * 0.85) {
        runOnJS(hapticMedium)()
        runOnJS(parkAndTrigger)()
      } else {
        x.value = withSpring(0, SPRINGS.snappy)
      }
    })

  const tapGesture = Gesture.Tap()
    .enabled(canInteract)
    .onEnd(() => {
      runOnJS(handleTap)()
    })

  const composedGesture = Gesture.Race(panGesture, tapGesture)

  const onLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width
    setTrackW(width)
    const end = Math.max(0, width - PUCK - INSET * 2)
    if (succeeded && end > 0) {
      x.value = withSpring(end, SPRINGS.snappy)
    } else if (!succeeded && !loading) {
      x.value = 0
    }
  }

  return (
    <View
      testID="slide-submit-track"
      onLayout={onLayout}
      style={[styles.track, { backgroundColor: trackColor, opacity: disabled ? 0.5 : 1 }]}
    >
      <Animated.Text
        style={[
          styles.label,
          labelStyle,
          { color: tokens.textOnAccent, fontFamily: fontFamilies.semiBold },
        ]}
      >
        {label}
      </Animated.Text>
      <View style={styles.chevrons} pointerEvents="none">
        <ChevronRight color={tokens.textOnAccent} size={16} opacity={0.5} />
        <ChevronRight color={tokens.textOnAccent} size={16} opacity={0.7} />
      </View>
      <GestureDetector gesture={composedGesture}>
        <Animated.View
          style={[styles.puck, puckStyle, { backgroundColor: tokens.bgSurfaceSolid }]}
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          {loading ? (
            <Loader color={puckToneColor} size={20} />
          ) : succeeded ? (
            <AnimatedCheck visible strokeColor={puckToneColor} />
          ) : (
            <ChevronRight color={puckToneColor} size={22} />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    minHeight: 52,
    borderRadius: 9999,
    justifyContent: 'center',
    paddingHorizontal: PUCK + 24,
    overflow: 'hidden',
  },
  label: {
    textAlign: 'center',
    fontSize: 15,
    paddingVertical: 14,
  },
  chevrons: {
    position: 'absolute',
    right: 56,
    flexDirection: 'row',
    gap: -6,
  },
  puck: {
    position: 'absolute',
    left: INSET,
    top: INSET,
    width: PUCK,
    height: PUCK,
    borderRadius: PUCK / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
})