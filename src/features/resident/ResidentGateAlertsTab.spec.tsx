import React from 'react'
import { render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ResidentGateAlertsTab } from '@/features/resident/ResidentGateAlertsTab'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import type { GateEntry } from '@/core/api/gateSchemas'
import '@/i18n'

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => ReactLib.createElement(View)
  return new Proxy({}, { get: () => icon })
})

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  const fadeChain = {
    springify: () => fadeChain,
    damping: () => fadeChain,
    stiffness: () => fadeChain,
    duration: () => fadeChain,
  }
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => false,
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
    withRepeat: (value: number) => value,
    FadeInDown: fadeChain,
    FadeOutUp: fadeChain,
    FadeInUp: fadeChain,
    LinearTransition: fadeChain,
    Easing: {
      inOut: () => (t: number) => t,
      ease: (t: number) => t,
      out: () => (t: number) => t,
      bezier: () => (t: number) => t,
    },
    runOnJS: (fn: () => void) => fn,
    useAnimatedProps: () => ({}),
  }
})
jest.mock('@/design-system/motion', () => ({ hapticLight: jest.fn(), hapticWarning: jest.fn() }))
jest.mock('@/design-system/primitives/SlideToSubmitButton', () => {
  const ReactLib = require('react') as typeof import('react')
  const { Text } = require('react-native') as typeof import('react-native')
  return {
    SlideToSubmitButton: ({ label }: { label: string }) => ReactLib.createElement(Text, null, label),
  }
})
jest.mock('@/design-system/primitives/ConfirmTapButton', () => {
  const ReactLib = require('react') as typeof import('react')
  const { Text } = require('react-native') as typeof import('react-native')
  return {
    ConfirmTapButton: ({ label }: { label: string }) => ReactLib.createElement(Text, null, label),
  }
})
jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => ({
    gate: { fetchEntryPhotoUri: jest.fn(), evictPhoto: jest.fn() },
  }),
}))

async function wrap(ui: React.ReactElement) {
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

function pending(id: string): GateEntry {
  return {
    id,
    clientIdempotencyKey: id,
    flatId: 'f1',
    entryType: 'DELIVERY',
    status: 'PENDING',
    visitorName: 'Courier',
    deliveryPartner: 'AMAZON',
    hasPhoto: false,
    isHighPriority: false,
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
  }
}

describe('ResidentGateAlertsTab', () => {
  it('renders new pending SSE entries instead of empty state', async () => {
    const { getByText, rerender } = await wrap(
      <ResidentGateAlertsTab
        pendingEntries={[]}
        recentDecidedEntries={[]}
        loading={false}
        error={null}
        refresh={async () => undefined}
        decide={async () => pending('x')}
        onOpenPhoto={jest.fn()}
      />,
    )
    expect(getByText('No pending gate requests')).toBeTruthy()

    rerender(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <ThemeProvider>
          <ResidentGateAlertsTab
            pendingEntries={[pending('live-2')]}
            recentDecidedEntries={[]}
            loading={false}
            error={null}
            refresh={async () => undefined}
            decide={async () => pending('x')}
            onOpenPhoto={jest.fn()}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    )

    await waitFor(() => {
      expect(getByText('Courier')).toBeTruthy()
    })
  })

  it('shows recent activity with approved badge', async () => {
    const { getByText } = await wrap(
      <ResidentGateAlertsTab
        pendingEntries={[]}
        recentDecidedEntries={[
          {
            ...pending('done-1'),
            status: 'APPROVED',
            decidedAt: '2026-01-01T12:00:00.000Z',
          },
        ]}
        loading={false}
        error={null}
        refresh={async () => undefined}
        decide={async () => pending('x')}
        onOpenPhoto={jest.fn()}
      />,
    )
    expect(getByText('Recent activity')).toBeTruthy()
    expect(getByText('Approved')).toBeTruthy()
  })
})