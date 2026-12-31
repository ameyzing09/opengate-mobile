import React from 'react'
import { act, render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PendingGateSpotlight } from '@/design-system/primitives/PendingGateSpotlight'
import { GateAlertCardBody } from '@/design-system/primitives/GateAlertCardBody'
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
jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn(),
  hapticSelection: jest.fn(),
  hapticWarning: jest.fn(),
}))
jest.mock('@/design-system/primitives/SlideToSubmitButton', () => {
  const ReactLib = require('react') as typeof import('react')
  const { Text } = require('react-native') as typeof import('react-native')
  return {
    SlideToSubmitButton: ({
      label,
      succeeded = false,
      resetKey,
    }: {
      label: string
      succeeded?: boolean
      resetKey?: string | number
    }) =>
      ReactLib.createElement(
        Text,
        { testID: `slide-reset-${resetKey}`, accessibilityState: { checked: succeeded } },
        label,
      ),
  }
})
jest.mock('@/design-system/primitives/ConfirmTapButton', () => {
  const ReactLib = require('react') as typeof import('react')
  const { Text } = require('react-native') as typeof import('react-native')
  return {
    ConfirmTapButton: ({ label }: { label: string }) => ReactLib.createElement(Text, null, label),
  }
})

function mockEntry(overrides: Partial<GateEntry> & { id: string }): GateEntry {
  const { id, ...rest } = overrides
  return {
    id,
    clientIdempotencyKey: id,
    flatId: 'f1',
    wing: 'B',
    flatNumber: '304',
    entryType: 'DELIVERY',
    status: 'PENDING',
    visitorName: 'Salman Khan',
    deliveryPartner: 'AMAZON',
    vehicleNumber: 'MH12AB1234',
    hasPhoto: false,
    isHighPriority: false,
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
    ...rest,
  }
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

describe('GateAlertCardBody', () => {
  it('shows entry type, Amazon partner, and vehicle plate', async () => {
    const { getByText } = await wrap(
      <GateAlertCardBody entry={mockEntry({ id: 'd1' })} />,
    )
    expect(getByText('Delivery')).toBeTruthy()
    expect(getByText('Amazon')).toBeTruthy()
    expect(getByText('MH12AB1234')).toBeTruthy()
    expect(getByText('Salman Khan')).toBeTruthy()
  })
})

describe('PendingGateSpotlight', () => {
  it('hides pager for a single entry and omits leave at gate on visitors', async () => {
    const visitor = mockEntry({ id: 'v1', entryType: 'VISITOR', deliveryPartner: undefined })
    const { queryByText, queryByLabelText } = await wrap(
      <PendingGateSpotlight
        entries={[visitor]}
        index={0}
        onIndexChange={jest.fn()}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />,
    )
    expect(queryByText('1 / 1')).toBeNull()
    expect(queryByText('Leave at gate')).toBeNull()
    expect(queryByLabelText('Previous alert')).toBeNull()
  })

  it('shows pager when multiple entries exist', async () => {
    const { getByText } = await wrap(
      <PendingGateSpotlight
        entries={[mockEntry({ id: 'a' }), mockEntry({ id: 'b', visitorName: 'Other' })]}
        index={0}
        onIndexChange={jest.fn()}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />,
    )
    expect(getByText('1 / 2')).toBeTruthy()
  })

  it('shows a fresh idle slider after the next pending entry shifts to index 0', async () => {
    const entryOne = mockEntry({ id: 'entry-1' })
    const entryTwo = mockEntry({ id: 'entry-2', visitorName: 'Next visitor' })
    const { getByTestId, rerender } = await wrap(
      <PendingGateSpotlight
        entries={[entryOne, entryTwo]}
        index={0}
        onIndexChange={jest.fn()}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
        approveSucceeded
      />,
    )
    expect(getByTestId('slide-reset-entry-1').props.accessibilityState?.checked).toBe(true)

    await act(async () => {
      rerender(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <ThemeProvider>
            <PendingGateSpotlight
              entries={[entryTwo]}
              index={0}
              onIndexChange={jest.fn()}
              onApprove={jest.fn()}
              onDeny={jest.fn()}
              approveSucceeded={false}
            />
          </ThemeProvider>
        </SafeAreaProvider>,
      )
    })

    expect(getByTestId('slide-reset-entry-2').props.accessibilityState?.checked).toBe(false)
  })

  it('shows leave at gate only for delivery entries', async () => {
    const { getByText } = await wrap(
      <PendingGateSpotlight
        entries={[mockEntry({ id: 'd1' })]}
        index={0}
        onIndexChange={jest.fn()}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
        onLeaveAtGate={jest.fn()}
      />,
    )
    expect(getByText('Leave at gate')).toBeTruthy()
  })
})