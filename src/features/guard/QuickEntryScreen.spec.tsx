import React from 'react'
import { render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QuickEntryScreen } from '@/features/guard/QuickEntryScreen'
import { ThemeProvider } from '@/design-system/ThemeProvider'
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
  }
})

jest.mock('@/design-system/motion', () => ({
  SPRINGS: { sheet: { stiffness: 440, damping: 40, mass: 0.9 } },
  hapticLight: jest.fn(),
  hapticMedium: jest.fn(),
}))

jest.mock('expo-camera', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    CameraView: View,
    useCameraPermissions: () => [{ granted: true }, jest.fn()],
  }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => ReactLib.createElement(View)
  return new Proxy({}, { get: () => icon })
})

jest.mock('@/features/guard/useQuickEntry', () => ({
  useQuickEntry: () => ({
    entryType: 'DELIVERY',
    setEntryType: jest.fn(),
    wings: ['B'],
    wing: 'B',
    setWing: jest.fn(),
    visibleFlats: [{ flatId: 'f1', wing: 'B', flatNumber: '304', occupancyStatus: 'OCCUPIED' }],
    flat: { flatId: 'f1', wing: 'B', flatNumber: '304', occupancyStatus: 'OCCUPIED' },
    setFlat: jest.fn(),
    visitorName: '',
    setVisitorName: jest.fn(),
    vehicle: '',
    setVehicle: jest.fn(),
    partner: 'SWIGGY',
    setPartner: jest.fn(),
    partners: ['SWIGGY', 'AMAZON', 'BLINKIT', 'ZOMATO', 'OTHER'],
    photoUri: 'file:///shot.jpg',
    setPhotoUri: jest.fn(),
    loading: false,
    error: null,
    submit: jest.fn(),
    canSubmit: true,
  }),
}))

function wrap(ui: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('QuickEntryScreen', () => {
  it('shows localized delivery labels, photo preview, and all entry types', async () => {
    const { getByText, queryByText, getByTestId } = await wrap(<QuickEntryScreen />)
    expect(getByText('Swiggy')).toBeTruthy()
    expect(queryByText(/deliveryPartner\./)).toBeNull()
    expect(getByTestId('gate-photo-preview')).toBeTruthy()
    expect(getByText('Visitor')).toBeTruthy()
    expect(getByText('Delivery')).toBeTruthy()
    expect(getByText('Daily help')).toBeTruthy()
    expect(getByText('Child alert')).toBeTruthy()
  })
})
