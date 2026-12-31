const gestureRef: {
  panUpdate?: (translationX: number) => void
  panEnd?: () => void
  tapEnd?: () => void
} = {}

jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn().mockResolvedValue(undefined),
  hapticWarning: jest.fn().mockResolvedValue(undefined),
  hapticMedium: jest.fn().mockResolvedValue(undefined),
  hapticSuccess: jest.fn().mockResolvedValue(undefined),
  hapticSelection: jest.fn().mockResolvedValue(undefined),
  SPRINGS: { snappy: {}, checkDraw: {} },
  TIMING: {},
  LIST_STAGGER: {},
  runSnappy: (v: number) => v,
  runSheet: (v: number) => v,
  runReveal: () => 1,
}))

jest.mock('react-native-reanimated', () => {
  const { View, Text } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, Text, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (initial: number) => ({ value: initial }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    withSpring: (value: number, _spring?: unknown, onDone?: (finished?: boolean) => void) => {
      if (onDone) onDone(true)
      return value
    },
    withSequence: (...values: number[]) => values[values.length - 1],
    withTiming: (value: number) => value,
    runOnJS: (fn: () => void) => fn,
  }
})

jest.mock('react-native-gesture-handler', () => {
  const React = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')

  const gestureBuilder = () => {
    const chain: Record<string, unknown> = {}
    const self = () => chain
    chain.enabled = self
    chain.activeOffsetX = self
    chain.failOffsetY = self
    chain.onUpdate = (updateFn: (event: { translationX: number }) => void) => {
      gestureRef.panUpdate = (translationX: number) => updateFn({ translationX })
      return self()
    }
    chain.onEnd = (endFn: () => void) => {
      chain._endFn = endFn
      return self()
    }
    return chain
  }

  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    Gesture: {
      Pan: () => {
        const chain = gestureBuilder()
        const baseOnEnd = chain.onEnd
        chain.onEnd = (endFn: () => void) => {
          gestureRef.panEnd = endFn
          return baseOnEnd(endFn)
        }
        return chain
      },
      Tap: () => {
        const chain = gestureBuilder()
        const baseOnEnd = chain.onEnd
        chain.onEnd = (endFn: () => void) => {
          gestureRef.tapEnd = endFn
          return baseOnEnd(endFn)
        }
        return chain
      },
      Race: (...gestures: unknown[]) => gestures[0],
    },
  }
})

jest.mock('lucide-react-native', () => {
  const React = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => <View />
  return { ChevronRight: icon, Loader: icon }
})

jest.mock('@/design-system/primitives/AnimatedCheck', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { AnimatedCheck: () => <View testID="animated-check" /> }
})

import type { ReactElement } from 'react'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { hapticLight, hapticSuccess } from '@/design-system/motion'

async function wrap(ui: ReactElement) {
  return render(
    <GestureHandlerRootView>
      <ThemeProvider>{ui}</ThemeProvider>
    </GestureHandlerRootView>,
  )
}

const TRACK_WIDTH = 300

async function layoutTrack(
  getByTestId: (id: string) => { props: { onLayout?: (e: unknown) => void } },
) {
  await act(async () => {
    fireEvent(getByTestId('slide-submit-track'), 'layout', {
      nativeEvent: { layout: { width: TRACK_WIDTH, height: 52 } },
    })
  })
}

describe('SlideToSubmitButton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    gestureRef.panUpdate = undefined
    gestureRef.panEnd = undefined
    gestureRef.tapEnd = undefined
  })

  it('with requireSlide: tap does not invoke onTrigger and uses light haptic', async () => {
    const onTrigger = jest.fn()
    const { getByTestId } = await wrap(
      <SlideToSubmitButton label="Allow entry" requireSlide onTrigger={onTrigger} />,
    )
    await layoutTrack(getByTestId)
    gestureRef.tapEnd?.()
    expect(onTrigger).not.toHaveBeenCalled()
    expect(hapticLight).toHaveBeenCalled()
    expect(hapticSuccess).not.toHaveBeenCalled()
  })

  it('with requireSlide: slide completion invokes onTrigger', async () => {
    const onTrigger = jest.fn()
    const { getByTestId } = await wrap(
      <SlideToSubmitButton label="Allow entry" requireSlide onTrigger={onTrigger} />,
    )
    await layoutTrack(getByTestId)
    await waitFor(() => {
      expect(gestureRef.panUpdate).toBeDefined()
    })
    gestureRef.panUpdate?.(TRACK_WIDTH)
    gestureRef.panEnd?.()
    expect(onTrigger).toHaveBeenCalledTimes(1)
  })

  it('with requireSlide: resetKey and succeeded=false keep slide enabled after success', async () => {
    const onTrigger = jest.fn()
    const { getByTestId, rerender } = await wrap(
      <SlideToSubmitButton
        label="Allow entry"
        requireSlide
        succeeded
        resetKey={0}
        onTrigger={onTrigger}
      />,
    )
    await layoutTrack(getByTestId)
    await act(async () => {
      rerender(
        <GestureHandlerRootView>
          <ThemeProvider>
            <SlideToSubmitButton
              label="Allow entry"
              requireSlide
              succeeded={false}
              resetKey={1}
              onTrigger={onTrigger}
            />
          </ThemeProvider>
        </GestureHandlerRootView>,
      )
    })
    await layoutTrack(getByTestId)
    onTrigger.mockClear()
    gestureRef.panUpdate?.(TRACK_WIDTH)
    gestureRef.panEnd?.()
    expect(onTrigger).toHaveBeenCalledTimes(1)
  })

  it('changing resetKey from entry-1 to entry-2 clears succeeded chrome and re-enables slide', async () => {
    const onTrigger = jest.fn()
    const { getByTestId, queryByTestId, rerender } = await wrap(
      <SlideToSubmitButton
        label="Allow entry"
        requireSlide
        succeeded
        resetKey="entry-1"
        onTrigger={onTrigger}
      />,
    )
    await layoutTrack(getByTestId)
    expect(queryByTestId('animated-check')).toBeTruthy()

    await act(async () => {
      rerender(
        <GestureHandlerRootView>
          <ThemeProvider>
            <SlideToSubmitButton
              label="Allow entry"
              requireSlide
              succeeded={false}
              resetKey="entry-2"
              onTrigger={onTrigger}
            />
          </ThemeProvider>
        </GestureHandlerRootView>,
      )
    })
    await layoutTrack(getByTestId)
    expect(queryByTestId('animated-check')).toBeNull()
    onTrigger.mockClear()
    gestureRef.panUpdate?.(TRACK_WIDTH)
    gestureRef.panEnd?.()
    expect(onTrigger).toHaveBeenCalledTimes(1)
  })

  it('without requireSlide: tap invokes onTrigger', async () => {
    const onTrigger = jest.fn()
    const { getByTestId } = await wrap(
      <SlideToSubmitButton label="Sign in" onTrigger={onTrigger} />,
    )
    await layoutTrack(getByTestId)
    gestureRef.tapEnd?.()
    expect(onTrigger).toHaveBeenCalledTimes(1)
  })
})