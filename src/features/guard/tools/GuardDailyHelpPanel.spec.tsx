import React from 'react'
import { Keyboard } from 'react-native'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { GuardDailyHelpPanel } from '@/features/guard/tools/GuardDailyHelpPanel'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
    withSequence: (...args: number[]) => args[args.length - 1],
  }
})

jest.mock('@/design-system/motion', () => ({
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
  hapticLight: jest.fn(),
}))

jest.mock('@/design-system/primitives/Skeleton', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { SkeletonList: () => <View />, SkeletonCard: () => <View /> }
})

jest.mock('expo-camera', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { CameraView: View, useCameraPermissions: () => [{ granted: false }, jest.fn()] }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})

const staffId = '11111111-1111-4111-8111-111111111111'
const attendance = {
  id: '22222222-2222-4222-8222-222222222222',
  staffId,
  fullName: 'Asha',
  direction: 'IN' as const,
  recordedAt: '2026-01-01T10:00:00.000Z',
}

const mockServices = {
  dailyHelp: {
    list: jest.fn(),
    checkInOut: jest.fn(),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 59, left: 0, right: 0, bottom: 0 },
}

async function renderPanel() {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <GuardDailyHelpPanel />
      </ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('GuardDailyHelpPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockServices.dailyHelp.list.mockResolvedValue([])
    mockServices.dailyHelp.checkInOut.mockResolvedValue(attendance)
  })

  afterEach(async () => {
    await cleanup()
  })

  it('masks the staff PIN with secureTextEntry', async () => {
    const view = await renderPanel()
    await waitFor(() => expect(mockServices.dailyHelp.list).toHaveBeenCalled())
    expect(view.getByLabelText('6-digit staff PIN').props.secureTextEntry).toBe(true)
  })

  it('clears the PIN and disables Check in / out after a successful check-in', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined)
    const view = await renderPanel()
    await waitFor(() => expect(mockServices.dailyHelp.list).toHaveBeenCalled())
    expect(view.getByLabelText('Check in / out')).toBeDisabled()

    await act(async () => {
      fireEvent.changeText(view.getByLabelText('6-digit staff PIN'), '123456')
    })
    expect(view.getByLabelText('Check in / out')).not.toBeDisabled()

    await act(async () => {
      fireEvent.press(view.getByLabelText('Check in / out'))
    })

    await waitFor(() => expect(mockServices.dailyHelp.checkInOut).toHaveBeenCalled())
    expect(view.getByLabelText('6-digit staff PIN').props.value).toBe('')
    expect(view.getByLabelText('Check in / out')).toBeDisabled()
    expect(dismiss).toHaveBeenCalled()
    dismiss.mockRestore()
  })
})
