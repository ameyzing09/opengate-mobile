import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { ResidentCommunityTab } from '@/features/resident/community/ResidentCommunityTab'
import { NoticesPollsScreen } from '@/features/resident/community/NoticesPollsScreen'
import { HelpdeskPanel } from '@/features/resident/services/HelpdeskPanel'
import { AmenitiesPanel } from '@/features/resident/services/AmenitiesPanel'
import { BookAmenityScreen } from '@/features/resident/services/BookAmenityScreen'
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
    useAnimatedProps: () => ({}),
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
  hapticWarning: jest.fn(),
  hapticSelection: jest.fn(),
}))

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})

jest.mock('expo-blur', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { BlurView: View }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})

jest.mock('@/design-system/primitives/Skeleton', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { SkeletonList: () => <View />, SkeletonCard: () => <View /> }
})

const notice = {
  id: 'n1',
  title: 'Water shutdown',
  body: 'Tomorrow 10-2',
  category: 'MAINTENANCE' as const,
  isPinned: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  hasRead: false,
}

const poll = {
  id: 'p1',
  question: 'Pool open?',
  description: 'Weekend hours',
  closesAt: '2026-12-31T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  isClosed: false,
  totalVotes: 2,
  myFlatVotedOptionId: null,
  options: [{ id: 'opt-yes', label: 'Yes', sortOrder: 0, voteCount: 2 }],
}

const ticket = {
  id: 't1',
  ticketNumber: 'HD-001',
  flatId: 'f1',
  wing: 'B',
  flatNumber: '304',
  category: 'PLUMBING' as const,
  priority: 'MEDIUM' as const,
  status: 'RESOLVED' as const,
  title: 'Leak',
  description: 'Kitchen',
  hasIssuePhoto: false,
  hasResolutionPhoto: false,
  assignedToName: null,
  resolutionNote: 'Pipe replaced',
  resolvedAt: '2026-01-02T00:00:00.000Z',
  rating: null,
  ratingComment: null,
  ratedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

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

const foreignBooking = {
  id: 'b-foreign',
  amenityId: 'a1',
  startsAt: '2027-01-15T04:30:00.000Z',
  endsAt: '2027-01-15T05:30:00.000Z',
  status: 'CONFIRMED' as const,
  isOwnFlat: false,
}

const mockServices = {
  notices: {
    list: jest.fn().mockResolvedValue([notice]),
    markRead: jest.fn().mockResolvedValue({ noticeId: 'n1', hasRead: true, readAt: 't' }),
  },
  polls: {
    list: jest.fn().mockResolvedValue([poll]),
    vote: jest.fn().mockRejectedValue(new ApiRequestError('already voted', 409)),
  },
  helpdesk: {
    listTickets: jest.fn().mockResolvedValue([ticket]),
    fetchPhotoUri: jest.fn(),
    evictPhoto: jest.fn(),
    cancelTicket: jest.fn(),
    rateTicket: jest.fn(),
  },
  amenities: {
    listAmenities: jest.fn().mockResolvedValue([amenity]),
    listBookings: jest.fn().mockResolvedValue([foreignBooking]),
    createBooking: jest
      .fn()
      .mockRejectedValue(new ApiRequestError('conflict', 409, 'BOOKING_SLOT_CONFLICT')),
    cancelBooking: jest.fn(),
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

describe('CommunityAndServices', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('renders community hub cards', async () => {
    const view = await wrap(<ResidentCommunityTab />)
    await waitFor(() => {
      expect(view.getByText('Notices & polls')).toBeTruthy()
    })
    expect(view.getByText('Society services')).toBeTruthy()
    expect(view.getByText('My flat & KYC')).toBeTruthy()
    expect(view.getByText('Accounts & society docs')).toBeTruthy()
    expect(view.queryByText('Slice 3B')).toBeNull()
  })

  it('marks a notice read', async () => {
    const view = await wrap(<NoticesPollsScreen />)
    await waitFor(() => {
      expect(view.getByText('Water shutdown')).toBeTruthy()
    })
    await fireEvent.press(view.getByText('Water shutdown'))
    await waitFor(() => {
      expect(mockServices.notices.markRead).toHaveBeenCalledWith('n1')
    })
    await fireEvent.press(view.getByLabelText('Close'))
    await waitFor(() => {
      expect(view.getByText('Read')).toBeTruthy()
    })
  })

  it('shows a poll 409 alert', async () => {
    const view = await wrap(<NoticesPollsScreen />)
    await waitFor(() => {
      expect(view.getByText('Water shutdown')).toBeTruthy()
    })
    await fireEvent.press(view.getByText('Polls'))
    await waitFor(() => {
      expect(view.getByText('Pool open?')).toBeTruthy()
    })
    await fireEvent.press(view.getByText('Yes'))
    await waitFor(() => {
      expect(view.getByRole('alert')).toBeTruthy()
    })
  })

  it('renders helpdesk resolution notes and a 1-5 star rating', async () => {
    const view = await wrap(<HelpdeskPanel />)
    await waitFor(() => {
      expect(view.getByText(/Pipe replaced/)).toBeTruthy()
    })
    expect(view.getByLabelText('Rate 1 stars')).toBeTruthy()
    expect(view.getByLabelText('Rate 5 stars')).toBeTruthy()
    expect(view.getByText('Submit rating & close')).toBeTruthy()
  })

  it('never exposes other flats PII on amenity bookings', async () => {
    const amenitiesView = await wrap(<AmenitiesPanel />)
    await waitFor(() => {
      expect(amenitiesView.getByText('Booked')).toBeTruthy()
    })
    expect(amenitiesView.queryByText('C')).toBeNull()
    expect(amenitiesView.queryByText('101')).toBeNull()
    expect(amenitiesView.queryByText('Birthday')).toBeNull()
  })

  it('shows amenity 409 conflict alert', async () => {
    const bookView = await wrap(<BookAmenityScreen />)
    await waitFor(() => {
      expect(bookView.getByText('Clubhouse Hall')).toBeTruthy()
    })
    await waitFor(() => {
      expect(bookView.getByLabelText('Confirm booking')).not.toBeDisabled()
    })
    await fireEvent.press(bookView.getByLabelText('Confirm booking'))
    await waitFor(() => {
      expect(bookView.getByRole('alert')).toBeTruthy()
    })
    expect(bookView.getByText('That slot was just booked. The timeline was refreshed.')).toBeTruthy()
  })
})
