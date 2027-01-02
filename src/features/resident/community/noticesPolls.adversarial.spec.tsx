import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { NoticesPollsScreen } from '@/features/resident/community/NoticesPollsScreen'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { Poll } from '@/core/polls/pollSchemas'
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

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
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

const openPoll: Poll = {
  id: 'p1',
  question: 'Pool open?',
  closesAt: '2026-12-31T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  isClosed: false,
  totalVotes: 0,
  myFlatVotedOptionId: null,
  options: [
    { id: 'opt-yes', label: 'Yes', sortOrder: 0, voteCount: 0 },
    { id: 'opt-no', label: 'No', sortOrder: 1, voteCount: 0 },
  ],
}

const mockServices = {
  notices: { list: jest.fn(), markRead: jest.fn() },
  polls: { list: jest.fn(), vote: jest.fn() },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

async function wrap() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>
        <NoticesPollsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('Notices and polls adversarial cases', () => {
  beforeEach(() => {
    mockServices.notices.list = jest.fn().mockResolvedValue([notice])
    mockServices.notices.markRead = jest.fn().mockResolvedValue({ noticeId: 'n1', hasRead: true, readAt: 't' })
    mockServices.polls.list = jest.fn().mockResolvedValue([openPoll])
    mockServices.polls.vote = jest.fn().mockResolvedValue({
      ...openPoll,
      myFlatVotedOptionId: 'opt-yes',
      totalVotes: 1,
    })
  })

  afterEach(async () => {
    await cleanup()
  })

  it('marks a notice read once and still shows the circular if markRead rejects', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)
    mockServices.notices.markRead = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('upstream 500', 500))
    const view = await wrap()
    await waitFor(() => expect(view.getByText('Water shutdown')).toBeTruthy())
    await fireEvent.press(view.getByText('Water shutdown'))
    await waitFor(() => expect(mockServices.notices.markRead).toHaveBeenCalledTimes(1))
    expect(view.getByText('Tomorrow 10-2')).toBeTruthy()
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(unhandled).toEqual([])
    process.off('unhandledRejection', onUnhandled)
  })


  it('does not fire duplicate votes while a vote is in flight', async () => {
    let release: ((poll: Poll) => void) | undefined
    mockServices.polls.vote = jest.fn().mockImplementation(
      () =>
        new Promise<Poll>((resolve) => {
          release = resolve
        }),
    )
    const view = await wrap()
    await waitFor(() => expect(view.getByText('Water shutdown')).toBeTruthy())
    await fireEvent.press(view.getByText('Polls'))
    await waitFor(() => expect(view.getByText('Yes')).toBeTruthy())
    await fireEvent.press(view.getByText('Yes'))
    await fireEvent.press(view.getByText('Yes'))
    await fireEvent.press(view.getByText('No'))
    expect(mockServices.polls.vote).toHaveBeenCalledTimes(1)
    release?.({ ...openPoll, myFlatVotedOptionId: 'opt-yes', totalVotes: 1 })
  })

  it('renders a 409 alert and refreshes poll state', async () => {
    mockServices.polls.vote = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('already voted', 409))
    const view = await wrap()
    await waitFor(() => expect(view.getByText('Water shutdown')).toBeTruthy())
    await fireEvent.press(view.getByText('Polls'))
    await waitFor(() => expect(view.getByText('Yes')).toBeTruthy())
    const listsBefore = (mockServices.polls.list as jest.Mock).mock.calls.length
    await fireEvent.press(view.getByText('Yes'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(view.getByText(/already voted|Refreshing results/i)).toBeTruthy()
    await waitFor(() =>
      expect((mockServices.polls.list as jest.Mock).mock.calls.length).toBeGreaterThan(listsBefore),
    )
  })

  it('disables options on closed and already-voted polls', async () => {
    mockServices.polls.list = jest.fn().mockResolvedValue([
      { ...openPoll, id: 'closed', question: 'Closed poll', isClosed: true },
      {
        ...openPoll,
        id: 'voted',
        question: 'Voted poll',
        myFlatVotedOptionId: 'opt-yes',
        totalVotes: 1,
      },
    ])
    const view = await wrap()
    await waitFor(() => expect(view.getByText('Water shutdown')).toBeTruthy())
    await fireEvent.press(view.getByText('Polls'))
    await waitFor(() => expect(view.getByText('Closed poll')).toBeTruthy())
    const yesButtons = view.getAllByText('Yes')
    for (const label of yesButtons) {
      await fireEvent.press(label)
    }
    expect(mockServices.polls.vote).not.toHaveBeenCalled()
  })
})
