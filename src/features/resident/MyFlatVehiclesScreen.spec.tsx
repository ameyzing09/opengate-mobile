import React from 'react'
import { render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { MyFlatVehiclesScreen } from '@/features/resident/MyFlatVehiclesScreen'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}))

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { inOut: () => (t: number) => t },
  }
})

jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn(),
  hapticWarning: jest.fn(),
}))

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})

const mockServices = {
  vehicles: {
    listMyFlat: jest.fn().mockResolvedValue([
      {
        id: 'veh-1',
        displayPlate: 'MH12AB1234',
        vehicleType: 'FOUR_WHEELER',
        makeModel: 'Swift',
        stickerNumber: 'S-19',
      },
    ]),
    create: jest.fn(),
    remove: jest.fn(),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

describe('MyFlatVehiclesScreen', () => {
  it('renders a keyed vehicle card with a read-only sticker badge', async () => {
    const view = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <ThemeProvider>
          <MyFlatVehiclesScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    )
    await waitFor(() => {
      expect(view.getByText('MH12AB1234')).toBeTruthy()
    })
    expect(view.getByText('Sticker S-19')).toBeTruthy()
    expect(view.getByText('Remove')).toBeTruthy()
    expect(view.getByText('Save vehicle')).toBeTruthy()
  })
})
