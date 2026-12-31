import React from 'react'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { GuardOfflineQueueTab } from '@/features/guard/GuardOfflineQueueTab'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import '@/i18n'

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withSpring: (v: number) => v,
    withTiming: (v: number) => v,
    Easing: { inOut: () => (t: number) => t, ease: (t: number) => t, out: () => (t: number) => t },
  }
})

jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn(),
}))

const mockRemoveByKeys = jest.fn().mockResolvedValue(undefined)
const mockListPending = jest.fn()
const mockFlushOfflineQueue = jest.fn()

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => ({
    offlineStore: {
      listPending: mockListPending,
      removeByKeys: mockRemoveByKeys,
    },
    gate: { flushOfflineQueue: mockFlushOfflineQueue },
  }),
}))

function wrap() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>
        <GuardOfflineQueueTab active />
      </ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('GuardOfflineQueueTab', () => {
  beforeEach(() => {
    mockRemoveByKeys.mockClear()
    mockListPending.mockResolvedValue([
      {
        id: '1',
        clientIdempotencyKey: 'key-1',
        payloadJson: JSON.stringify({
          clientIdempotencyKey: 'key-1',
          flatId: 'f1',
          flatNumber: '304',
          wing: 'B',
          entryType: 'VISITOR',
          isOfflineCaptured: true,
          clientCapturedAt: 't',
        }),
        createdAt: 't',
        retryCount: 2,
        lastError: 'Validation failed',
      },
    ])
  })

  it('renders wing-flat label and discards a queued row', async () => {
    const { findByText, getByText } = await wrap()
    expect(await findByText(/B-304/)).toBeTruthy()
    fireEvent.press(getByText('Discard'))
    await waitFor(() => {
      expect(mockRemoveByKeys).toHaveBeenCalledWith(['key-1'])
    })
  })
})