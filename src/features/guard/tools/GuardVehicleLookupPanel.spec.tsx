import React from 'react'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { GuardVehicleLookupPanel } from '@/features/guard/tools/GuardVehicleLookupPanel'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: () => ({}),
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
  }
})

jest.mock('@/design-system/motion', () => ({
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
  hapticLight: jest.fn(),
}))

jest.mock('@/design-system/primitives/Skeleton', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { SkeletonList: () => <View testID="vehicle-skeleton" />, SkeletonCard: () => <View /> }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})

const mockSearch = jest.fn()
const mockServices = {
  vehicles: { search: (...args: unknown[]) => mockSearch(...args) },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 59, left: 0, right: 0, bottom: 0 },
}

describe('GuardVehicleLookupPanel', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mockSearch.mockReset()
  })

  afterEach(() => {
    cleanup()
    jest.useRealTimers()
  })

  it('keeps the search input mounted and editable while a debounced search loads and after results', async () => {
    let resolveSearch: ((rows: unknown[]) => void) | undefined
    mockSearch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve
        }),
    )

    const view = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <GuardVehicleLookupPanel />
        </ThemeProvider>
      </SafeAreaProvider>,
    )

    const input = view.getByLabelText('Search by plate')
    await act(async () => {
      fireEvent.changeText(input, '12')
    })
    await act(async () => {
      jest.advanceTimersByTime(320)
    })

    const loadingInput = view.getByLabelText('Search by plate')
    expect(loadingInput).toBeTruthy()
    expect(loadingInput.props.editable).not.toBe(false)
    expect(view.getByTestId('vehicle-skeleton')).toBeTruthy()

    await act(async () => {
      resolveSearch?.([
        {
          id: '11111111-1111-4111-8111-111111111111',
          displayPlate: 'MH12AB1234',
          vehicleType: 'FOUR_WHEELER',
          makeModel: null,
          stickerNumber: null,
        },
      ])
    })

    await waitFor(() => expect(view.getByText('MH12AB1234')).toBeTruthy())
    const resultInput = view.getByLabelText('Search by plate')
    expect(resultInput.props.editable).not.toBe(false)
    expect(resultInput.props.value).toBe('12')
  })
})
