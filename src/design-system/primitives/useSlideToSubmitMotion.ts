import { useEffect, useRef, useState } from 'react'
import { LayoutChangeEvent } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated'
import {
  SPRINGS,
  hapticLight,
  hapticMedium,
  hapticSuccess,
} from '@/design-system/motion'
import { SLIDE_INSET, SLIDE_PUCK } from '@/design-system/primitives/slideToSubmitStyles'

const NUDGE_PX = 14

type Params = {
  disabled: boolean
  loading: boolean
  succeeded: boolean
  requireSlide: boolean
  resetKey: string | number
  onTrigger?: () => void
}

export function useSlideToSubmitMotion({
  disabled,
  loading,
  succeeded,
  requireSlide,
  resetKey,
  onTrigger,
}: Params) {
  const [trackW, setTrackW] = useState(0)
  const maxX = Math.max(0, trackW - SLIDE_PUCK - SLIDE_INSET * 2)
  const x = useSharedValue(0)
  const [committed, setCommitted] = useState(false)
  const prevResetKey = useRef(resetKey)
  const prevSucceeded = useRef(succeeded)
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
    if (resetKeyChanged || (succeededDropped && !loading)) snapIdle()
  }, [resetKey, succeeded, loading, x])

  useEffect(() => {
    if (succeeded && maxX > 0) x.value = withSpring(maxX, SPRINGS.snappy)
    else if (!succeeded && !loading && maxX > 0 && x.value >= maxX * 0.85) {
      x.value = withSpring(0, SPRINGS.snappy)
    }
  }, [succeeded, loading, maxX, x])

  const puckStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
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
      x.value = withSequence(withSpring(NUDGE_PX, SPRINGS.snappy), withSpring(0, SPRINGS.snappy))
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

  const onLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width
    setTrackW(width)
    const end = Math.max(0, width - SLIDE_PUCK - SLIDE_INSET * 2)
    if (succeeded && end > 0) x.value = withSpring(end, SPRINGS.snappy)
    else if (!succeeded && !loading) x.value = 0
  }

  return {
    puckStyle,
    labelStyle,
    composedGesture: Gesture.Race(panGesture, tapGesture),
    onLayout,
  }
}