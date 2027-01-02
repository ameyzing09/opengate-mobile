import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { AmenitiesPanel } from '@/features/resident/services/AmenitiesPanel'
import { BookAmenityScreen } from '@/features/resident/services/BookAmenityScreen'
import { AmenityBookingCard } from '@/features/resident/services/AmenityBookingCard'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('expo-router', () => {
  const ReactLib = require('react') as typeof import('react')
  return {
    router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      ReactLib.useEffect(() => {
        const cleanup = effect()
        return typeof cleanup === 'function' ? cleanup : undefined
      }, [effect])
    },
  }
})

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
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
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

const amenity = {
  id: 'a1',
  name: 'Clubhouse Hall',
  description: null,
  location: null,
  openMinute: 360,
  closeMinute: 480,
  slotDurationMinutes: 60,
  maxBookingHours: 2,
  maxAdvanceDays: 7,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const leakedForeign = {
  id: 'b-foreign',
  amenityId: 'a1',
  startsAt: '2027-01-15T04:30:00.000Z',
  endsAt: '2027-01-15T05:30:00.000Z',
  status: 'CONFIRMED' as const,
  isOwnFlat: false,
  wing: 'C',
  flatNumber: '101',
  purpose: 'Birthday',
  residentName: 'Other Resident',
}

const mockServices = {
  amenities: {
    listAmenities: jest.fn().mockResolvedValue([amenity]),
    listBookings: jest.fn().mockResolvedValue([leakedForeign]),
    createBooking: jest.fn(),
    cancelBooking: jest.fn(),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

async function wrap(node: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>{node}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('Amenity booking adversarial cases', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('preserves amenity, date, and purpose after a 409 slot conflict', async () => {
    mockServices.amenities.createBooking = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('conflict', 409, 'BOOKING_SLOT_CONFLICT'))
    const view = await wrap(<BookAmenityScreen />)
    await waitFor(() => expect(view.getByText('Clubhouse Hall')).toBeTruthy())
    await fireEvent.changeText(view.getByLabelText('Purpose (optional)'), 'AGM rehearsal')
    await waitFor(() => expect(view.getByLabelText('Confirm booking')).not.toBeDisabled())
    await fireEvent.press(view.getByLabelText('Confirm booking'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(view.getByText('Clubhouse Hall')).toBeTruthy()
    expect(view.getByDisplayValue('AGM rehearsal')).toBeTruthy()
    expect(view.getByLabelText('Confirm booking')).toBeTruthy()
  })

  it('never renders foreign flat PII or a cancel action for other flats', async () => {
    const panel = await wrap(<AmenitiesPanel />)
    await waitFor(() => expect(panel.getByText('Booked')).toBeTruthy())
    expect(panel.queryByText('C')).toBeNull()
    expect(panel.queryByText('101')).toBeNull()
    expect(panel.queryByText('Birthday')).toBeNull()
    expect(panel.queryByText('Other Resident')).toBeNull()
    expect(panel.queryByLabelText('Cancel')).toBeNull()
    await cleanup()
    const card = await wrap(
      <AmenityBookingCard booking={leakedForeign} busy={false} onCancel={jest.fn()} />,
    )
    expect(card.getByText('Booked')).toBeTruthy()
    expect(card.queryByText('101')).toBeNull()
    expect(card.queryByText('Birthday')).toBeNull()
    expect(card.queryByLabelText('Cancel')).toBeNull()
  })
})
