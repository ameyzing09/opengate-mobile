import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { HelpdeskPanel } from '@/features/resident/services/HelpdeskPanel'
import { HelpdeskTicketCard } from '@/features/resident/services/HelpdeskTicketCard'
import type { HelpdeskStatus, HelpdeskTicket } from '@/core/helpdesk/helpdeskSchemas'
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

function ticket(id: string, status: HelpdeskStatus, title: string): HelpdeskTicket {
  return {
    id,
    ticketNumber: id,
    flatId: 'f1',
    wing: 'B',
    flatNumber: '304',
    category: 'PLUMBING',
    priority: 'MEDIUM',
    status,
    title,
    description: 'Kitchen',
    hasIssuePhoto: false,
    hasResolutionPhoto: false,
    assignedToName: null,
    resolutionNote: status === 'RESOLVED' ? 'Fixed' : null,
    resolvedAt: status === 'RESOLVED' ? '2026-01-02T00:00:00.000Z' : null,
    rating: null,
    ratingComment: null,
    ratedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const mockServices = {
  helpdesk: {
    listTickets: jest.fn(),
    cancelTicket: jest.fn(),
    rateTicket: jest.fn(),
    fetchPhotoUri: jest.fn(),
    evictPhoto: jest.fn(),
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

describe('Helpdesk isolation and rating gates', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('keeps ticket B interactive while ticket A cancel is in flight', async () => {
    mockServices.helpdesk.listTickets = jest
      .fn()
      .mockResolvedValue([ticket('tA', 'OPEN', 'Tap A'), ticket('tB', 'OPEN', 'Tap B')])
    mockServices.helpdesk.cancelTicket = jest.fn().mockImplementation(
      () => new Promise(() => undefined),
    )
    const view = await wrap(<HelpdeskPanel />)
    await waitFor(() => expect(view.getByText('Tap A')).toBeTruthy())
    const cancelButtons = view.getAllByLabelText('Cancel ticket')
    await fireEvent.press(cancelButtons[0]!)
    await fireEvent.press(view.getAllByLabelText('Yes, cancel')[0]!)
    await waitFor(() => expect(mockServices.helpdesk.cancelTicket).toHaveBeenCalledWith('tA'))
    expect(view.getByText('Tap B')).toBeTruthy()
    const remaining = view.getAllByLabelText('Cancel ticket')
    expect(remaining.length).toBeGreaterThanOrEqual(1)
    expect(remaining[remaining.length - 1]).not.toBeDisabled()
  })

  it('shows rating controls only on unresolved RESOLVED tickets', async () => {
    const statuses: HelpdeskStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED', 'CANCELLED', 'RESOLVED']
    for (const status of statuses) {
      const view = await wrap(
        <HelpdeskTicketCard
          ticket={ticket(`t-${status}`, status, status)}
          busy={false}
          onCancel={jest.fn()}
          onRated={jest.fn()}
          onOpenPhoto={jest.fn()}
        />,
      )
      if (status === 'RESOLVED') {
        expect(view.getByLabelText('Rate 1 stars')).toBeTruthy()
      } else {
        expect(view.queryByLabelText('Rate 1 stars')).toBeNull()
      }
      await cleanup()
    }
  })
})
