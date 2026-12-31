import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  impactAsync,
  notificationAsync,
  selectionAsync,
} from 'expo-haptics'
import { Easing, withSpring, withTiming } from 'react-native-reanimated'

export const SPRINGS = {
  snappy: { stiffness: 600, damping: 40, mass: 0.8 },
  sheet: { stiffness: 440, damping: 40, mass: 0.9 },
  checkDraw: { stiffness: 260, damping: 30, mass: 0.8 },
} as const

export const TIMING = {
  reveal: { duration: 500, bezier: [0.22, 1, 0.36, 1] as const },
} as const

export const LIST_STAGGER = { staggerMs: 40, delayMs: 10, offsetY: 6 } as const

export function runSnappy(toValue: number) {
  'worklet'
  return withSpring(toValue, SPRINGS.snappy)
}

export function runSheet(toValue: number) {
  'worklet'
  return withSpring(toValue, SPRINGS.sheet)
}

export function runReveal(onDone?: () => void) {
  'worklet'
  return withTiming(
    1,
  {
      duration: TIMING.reveal.duration,
      easing: Easing.bezier(
        TIMING.reveal.bezier[0],
        TIMING.reveal.bezier[1],
        TIMING.reveal.bezier[2],
        TIMING.reveal.bezier[3],
      ),
    },
    onDone,
  )
}

export async function hapticSelection() {
  await selectionAsync()
}

export async function hapticLight() {
  await impactAsync(ImpactFeedbackStyle.Light)
}

export async function hapticMedium() {
  await impactAsync(ImpactFeedbackStyle.Medium)
}

export async function hapticWarning() {
  await notificationAsync(NotificationFeedbackType.Warning)
}

export async function hapticSuccess() {
  await notificationAsync(NotificationFeedbackType.Success)
}