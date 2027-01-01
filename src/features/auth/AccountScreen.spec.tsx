import '@/i18n'
import i18n from '@/i18n'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AccountScreen } from '@/features/auth/AccountScreen'
import { ThemeProvider, useTheme } from '@/design-system/ThemeProvider'
import type { AppServices } from '@/providers/createAppServices'

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    replace: jest.fn(),
    canDismiss: () => true,
    dismissAll: jest.fn(),
  },
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => true,
    dismissAll: jest.fn(),
  }),
}))

jest.mock('react-native-reanimated', () => {
  const { View, Text: RNText } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, Text: RNText, createAnimatedComponent: (c: unknown) => c },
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
  return new Proxy({}, { get: () => icon })
})

jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn().mockResolvedValue(undefined),
  hapticSelection: jest.fn().mockResolvedValue(undefined),
  SPRINGS: { snappy: {}, sheet: {} },
}))

const mockServices = {
  auth: {
    getSessionUser: () => ({ role: 'GUARD', displayName: 'Gate' }),
    logout: jest.fn().mockResolvedValue(undefined),
  },
  offlineStore: {
    countPending: jest.fn().mockResolvedValue(2),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

function ThemeProbe() {
  const { mode } = useTheme()
  return <Text testID="theme-mode">{mode}</Text>
}

describe('AccountScreen', () => {
  it('toggles theme and language and shows the guard offline warning', async () => {
    await i18n.changeLanguage('en')
    const view = await render(
      <GestureHandlerRootView>
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <ThemeProvider>
            <ThemeProbe />
            <AccountScreen />
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>,
    )

    expect(view.getByText('Account')).toBeTruthy()
    await waitFor(() => {
      expect(view.getByText('2 offline entries on this device are not synced yet.')).toBeTruthy()
    })

    await fireEvent.press(view.getByText('Dark'))
    await waitFor(() => {
      expect(view.getByTestId('theme-mode').props.children).toBe('dark')
    })

    await fireEvent.press(view.getByText('मराठी'))
    await waitFor(() => {
      expect(i18n.language).toBe('mr')
    })

    await fireEvent.press(view.getByText('हिंदी'))
    await waitFor(() => {
      expect(i18n.language).toBe('hi')
    })
  })
})
