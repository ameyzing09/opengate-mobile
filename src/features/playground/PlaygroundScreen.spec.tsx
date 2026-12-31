jest.mock('react-native-reanimated', () => {
  const { View, Text } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, Text, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    withSpring: (v: number) => v,
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { bezier: () => (t: number) => t, inOut: () => (t: number) => t },
  }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})

jest.mock('expo-blur', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { BlurView: View }
})

jest.mock('lucide-react-native', () => {
  const React = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => <View />
  return {
    Bell: icon,
    Home: icon,
    ScanLine: icon,
    Shield: icon,
    Truck: icon,
    User: icon,
    Wallet: icon,
    ChevronLeft: icon,
    UserRound: icon,
    Loader: icon,
    ChevronRight: icon,
  }
})

jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn().mockResolvedValue(undefined),
  hapticSelection: jest.fn().mockResolvedValue(undefined),
  SPRINGS: { sheet: { stiffness: 440, damping: 40, mass: 0.9 }, snappy: {} },
  TIMING: { reveal: { duration: 500, bezier: [0.22, 1, 0.36, 1] } },
}))

jest.mock('@/design-system/primitives/PendingGateSpotlight', () => ({
  PendingGateSpotlight: () => null,
}))

jest.mock('@/design-system/primitives/BottomSheet', () => {
  const React = require('react') as typeof import('react')
  const { View, Text, Pressable } = require('react-native') as typeof import('react-native')
  return {
    BottomSheet: ({
      open,
      title,
      children,
      onClose,
      closeAccessibilityLabel,
    }: {
      open: boolean
      title: string
      children?: React.ReactNode
      onClose: () => void
      closeAccessibilityLabel: string
    }) =>
      open ? (
        <View>
          <Text>{title}</Text>
          {children}
          <Pressable accessibilityLabel={closeAccessibilityLabel} onPress={onClose} />
        </View>
      ) : null,
  }
})

import '@/i18n'
import i18n from '@/i18n'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PlaygroundScreen } from '@/features/playground/PlaygroundScreen'
import { ThemeProvider, useTheme } from '@/design-system/ThemeProvider'

function ThemeProbe() {
  const { mode } = useTheme()
  return <Text testID="theme-mode">{mode}</Text>
}

function Harness() {
  return (
    <GestureHandlerRootView>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <ThemeProvider>
          <ThemeProbe />
          <PlaygroundScreen />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

describe('PlaygroundScreen account sheet', () => {
  it('opens AccountSheet and toggles theme and language live', async () => {
    await i18n.changeLanguage('en')
    const { getByLabelText, getByText, getByTestId, queryByText } = await render(<Harness />)

    expect(queryByText('Account')).toBeNull()
    await fireEvent.press(getByLabelText('Open account menu'))
    expect(getByText('Account')).toBeTruthy()

    await fireEvent.press(getByText('Dark'))
    await waitFor(() => {
      expect(getByTestId('theme-mode').props.children).toBe('dark')
    })

    await fireEvent.press(getByText('मराठी'))
    await waitFor(() => {
      expect(i18n.language).toBe('mr')
    })
    expect(getByText('डिझाइन प्लेग्राउंड')).toBeTruthy()

    await fireEvent.press(getByText('हिंदी'))
    await waitFor(() => {
      expect(i18n.language).toBe('hi')
    })
  })
})