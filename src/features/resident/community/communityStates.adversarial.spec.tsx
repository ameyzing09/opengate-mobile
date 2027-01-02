import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { ResidentCommunityTab } from '@/features/resident/community/ResidentCommunityTab'
import { NoticesPollsScreen } from '@/features/resident/community/NoticesPollsScreen'
import { HelpdeskPanel } from '@/features/resident/services/HelpdeskPanel'
import { AmenitiesPanel } from '@/features/resident/services/AmenitiesPanel'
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
  hapticSelection: jest.fn(),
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
  notices: { list: jest.fn(), markRead: jest.fn() },
  polls: { list: jest.fn(), vote: jest.fn() },
  helpdesk: { listTickets: jest.fn(), fetchPhotoUri: jest.fn(), evictPhoto: jest.fn() },
  amenities: { listAmenities: jest.fn(), listBookings: jest.fn() },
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

function hasProgressbar(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false
  const rec = node as { props?: { accessibilityRole?: string }; children?: unknown }
  if (rec.props?.accessibilityRole === 'progressbar') return true
  if (Array.isArray(rec.children)) return rec.children.some((child) => hasProgressbar(child))
  return hasProgressbar(rec.children)
}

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

describe('Slice 3A loading empty and error states', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('shows SkeletonList while community surfaces are loading', async () => {
    mockServices.notices.list = jest.fn().mockImplementation(() => new Promise(() => undefined))
    mockServices.polls.list = jest.fn().mockImplementation(() => new Promise(() => undefined))
    mockServices.helpdesk.listTickets = jest.fn().mockImplementation(() => new Promise(() => undefined))
    mockServices.amenities.listAmenities = jest.fn().mockImplementation(() => new Promise(() => undefined))
    const hub = await wrap(<ResidentCommunityTab />)
    expect(hasProgressbar(hub.toJSON())).toBe(true)
    await cleanup()
    const notices = await wrap(<NoticesPollsScreen />)
    expect(hasProgressbar(notices.toJSON())).toBe(true)
    await cleanup()
    const helpdesk = await wrap(<HelpdeskPanel />)
    expect(hasProgressbar(helpdesk.toJSON())).toBe(true)
    await cleanup()
    const amenities = await wrap(<AmenitiesPanel />)
    expect(hasProgressbar(amenities.toJSON())).toBe(true)
  })

  it('shows retryable errors on community surfaces', async () => {
    const fail = jest.fn().mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE'))
    mockServices.notices.list = fail
    mockServices.polls.list = fail
    mockServices.helpdesk.listTickets = fail
    mockServices.amenities.listAmenities = fail
    const hub = await wrap(<ResidentCommunityTab />)
    await waitFor(() => expect(hub.getByRole('alert')).toBeTruthy())
    expect(hub.getByLabelText('Try again')).toBeTruthy()
    await cleanup()
    const notices = await wrap(<NoticesPollsScreen />)
    await waitFor(() => expect(notices.getByRole('alert')).toBeTruthy())
    await fireEvent.press(notices.getByLabelText('Try again'))
    await cleanup()
    const helpdesk = await wrap(<HelpdeskPanel />)
    await waitFor(() => expect(helpdesk.getByRole('alert')).toBeTruthy())
    expect(helpdesk.getByLabelText('Try again')).toBeTruthy()
    await cleanup()
    const amenities = await wrap(<AmenitiesPanel />)
    await waitFor(() => expect(amenities.getByRole('alert')).toBeTruthy())
    expect(amenities.getByLabelText('Try again')).toBeTruthy()
  })

  it('shows empty copy for notices, polls, helpdesk, and amenities', async () => {
    mockServices.notices.list = jest.fn().mockResolvedValue([])
    mockServices.polls.list = jest.fn().mockResolvedValue([])
    mockServices.helpdesk.listTickets = jest.fn().mockResolvedValue([])
    mockServices.amenities.listAmenities = jest.fn().mockResolvedValue([])
    mockServices.amenities.listBookings = jest.fn().mockResolvedValue([])
    const hub = await wrap(<ResidentCommunityTab />)
    await waitFor(() => expect(hub.getByText('Notices & polls')).toBeTruthy())
    await cleanup()
    const notices = await wrap(<NoticesPollsScreen />)
    await waitFor(() => expect(notices.getByText('No notices right now.')).toBeTruthy())
    await fireEvent.press(notices.getByText('Polls'))
    await waitFor(() => expect(notices.getByText('No polls right now.')).toBeTruthy())
    await cleanup()
    const helpdesk = await wrap(<HelpdeskPanel />)
    await waitFor(() => expect(helpdesk.getByText('No complaints for your flat yet.')).toBeTruthy())
    await cleanup()
    const amenities = await wrap(<AmenitiesPanel />)
    await waitFor(() => expect(amenities.getByText('No slots for this day.')).toBeTruthy())
  })
})
