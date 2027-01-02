import React from 'react'
import { cleanup, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { ResidentCommunityTab } from '@/features/resident/community/ResidentCommunityTab'
import { NoticesPollsScreen } from '@/features/resident/community/NoticesPollsScreen'
import { HelpdeskPanel } from '@/features/resident/services/HelpdeskPanel'
import { AmenitiesPanel } from '@/features/resident/services/AmenitiesPanel'
import { BookAmenityScreen } from '@/features/resident/services/BookAmenityScreen'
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
    useReducedMotion: () => true,
    withSpring: (v: number) => v,
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { inOut: () => (t: number) => t, ease: (t: number) => t },
  }
})

jest.mock('@/design-system/motion', () => ({
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
  hapticLight: jest.fn(),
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

const mockServices = {
  notices: { list: jest.fn().mockResolvedValue([]), markRead: jest.fn() },
  polls: { list: jest.fn().mockResolvedValue([]), vote: jest.fn() },
  helpdesk: {
    listTickets: jest.fn().mockResolvedValue([]),
    fetchPhotoUri: jest.fn(),
    evictPhoto: jest.fn(),
  },
  amenities: {
    listAmenities: jest.fn().mockResolvedValue([amenity]),
    listBookings: jest.fn().mockResolvedValue([]),
  },
  directory: {
    getMyFlat: jest.fn().mockResolvedValue({
      id: 'f1',
      wing: 'B',
      flatNumber: '304',
      occupancyStatus: 'OCCUPIED',
      members: [],
      pets: [],
      emergencyContacts: [],
    }),
  },
  ledger: {
    getMyFlatLedger: jest.fn().mockResolvedValue({
      totalBilledPaise: 0,
      totalPaidPaise: 0,
      outstandingPaise: 0,
      bills: [],
      nocs: [],
    }),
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

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 40))
}

describe('Slice 3A useFocusEffect does not refetch forever', () => {
  afterEach(async () => {
    await cleanup()
    jest.clearAllMocks()
    mockServices.notices.list = jest.fn().mockResolvedValue([])
    mockServices.polls.list = jest.fn().mockResolvedValue([])
    mockServices.helpdesk.listTickets = jest.fn().mockResolvedValue([])
    mockServices.amenities.listAmenities = jest.fn().mockResolvedValue([amenity])
    mockServices.amenities.listBookings = jest.fn().mockResolvedValue([])
  })

  it('bounds list fetches after community hub and notices settle', async () => {
    const hub = await wrap(<ResidentCommunityTab />)
    await waitFor(() => expect(hub.getByText('Notices & polls')).toBeTruthy())
    await settle()
    const hubCalls = (mockServices.notices.list as jest.Mock).mock.calls.length
    await settle()
    expect((mockServices.notices.list as jest.Mock).mock.calls.length).toBe(hubCalls)
    expect(hubCalls).toBeLessThanOrEqual(4)
    await cleanup()
    const notices = await wrap(<NoticesPollsScreen />)
    await waitFor(() => expect(notices.getByText('No notices right now.')).toBeTruthy())
    await settle()
    const noticeCalls = (mockServices.notices.list as jest.Mock).mock.calls.length
    await settle()
    expect((mockServices.notices.list as jest.Mock).mock.calls.length).toBe(noticeCalls)
    expect(noticeCalls).toBeLessThanOrEqual(4)
  })

  it('bounds list fetches after helpdesk, amenities, and booking settle', async () => {
    const helpdesk = await wrap(<HelpdeskPanel />)
    await waitFor(() => expect(helpdesk.getByText('No complaints for your flat yet.')).toBeTruthy())
    await settle()
    const ticketCalls = (mockServices.helpdesk.listTickets as jest.Mock).mock.calls.length
    await settle()
    expect((mockServices.helpdesk.listTickets as jest.Mock).mock.calls.length).toBe(ticketCalls)
    expect(ticketCalls).toBeLessThanOrEqual(4)
    await cleanup()
    const amenities = await wrap(<AmenitiesPanel />)
    await waitFor(() => expect(amenities.getByText('Clubhouse Hall')).toBeTruthy())
    await settle()
    const amenityCalls = (mockServices.amenities.listAmenities as jest.Mock).mock.calls.length
    await settle()
    expect((mockServices.amenities.listAmenities as jest.Mock).mock.calls.length).toBe(amenityCalls)
    expect(amenityCalls).toBeLessThanOrEqual(8)
    await cleanup()
    const book = await wrap(<BookAmenityScreen />)
    await waitFor(() => expect(book.getByText('Clubhouse Hall')).toBeTruthy())
    await settle()
    const bookCalls = (mockServices.amenities.listAmenities as jest.Mock).mock.calls.length
    await settle()
    expect((mockServices.amenities.listAmenities as jest.Mock).mock.calls.length).toBe(bookCalls)
    expect(bookCalls).toBeLessThanOrEqual(10)
  })
})
