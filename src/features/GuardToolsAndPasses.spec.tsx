import React from 'react'
import { Share } from 'react-native'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { GuardDailyHelpPanel } from '@/features/guard/tools/GuardDailyHelpPanel'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { GuestPassCard } from '@/features/resident/passes/GuestPassCard'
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
    withRepeat: (value: number) => value,
    Easing: { inOut: () => (t: number) => t, ease: (t: number) => t },
  }
})

jest.mock('@/design-system/motion', () => ({
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
  hapticLight: jest.fn(),
  hapticWarning: jest.fn(),
  hapticSelection: jest.fn(),
}))

jest.mock('@/design-system/primitives/OfflineQrCode', () => ({
  OfflineQrCode: () => null,
}))

jest.mock('@/design-system/primitives/Skeleton', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { SkeletonList: () => <View />, SkeletonCard: () => <View /> }
})

jest.mock('@gorhom/bottom-sheet', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: View,
    BottomSheetScrollView: View,
    BottomSheetView: View,
    BottomSheetFooter: View,
    useBottomSheetSpringConfigs: () => ({}),
  }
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

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})

const pass = {
  id: '33333333-3333-4333-8333-333333333333',
  guestName: 'Maya',
  status: 'ACTIVE' as const,
  validFrom: '2026-01-01T10:00:00.000Z',
  validUntil: '2026-01-02T10:00:00.000Z',
  createdAt: '2026-01-01T09:00:00.000Z',
  otpCode: '482913',
  qrPayload: 'OPENGATE:PASS:22222222-2222-4222-8222-222222222222:482913',
}

const mockServices = {
  guestPasses: {
    revoke: jest.fn().mockResolvedValue({ ...pass, status: 'REVOKED' }),
  },
  dailyHelp: {
    list: jest.fn().mockRejectedValue(new Error('daily help down')),
    checkInOut: jest.fn(),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  ServicesProvider: ({ children }: { children: React.ReactNode }) => children,
  useServices: () => mockServices,
}))

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 59, left: 0, right: 0, bottom: 0 },
}

function renderScreen(node: React.ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>{node}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('GuardToolsAndPasses', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
    mockServices.guestPasses.revoke.mockResolvedValue({ ...pass, status: 'REVOKED' })
    jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' })
  })

  afterEach(() => {
    cleanup()
  })

  it('shows guard daily help role=alert on API failure without phone numbers', async () => {
    mockServices.dailyHelp.list.mockResolvedValue([])
    mockServices.dailyHelp.checkInOut.mockRejectedValue(new Error('Invalid PIN'))
    renderScreen(<GuardDailyHelpPanel />)
    await waitFor(() => expect(mockServices.dailyHelp.list).toHaveBeenCalled())
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('6-digit staff PIN'), '123456')
    })
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Check in / out'))
    })
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(screen.queryByText(/\+91/)).toBeNull()
  })

  it('renders resident pass OTP, share action, and two-tap revoke', async () => {
    renderScreen(
      <GuestPassCard pass={pass} societyName="Demo Society" flatLabel="B-304" onRevoked={jest.fn()} />,
    )
    await waitFor(() => {
      expect(screen.getByText('482913')).toBeTruthy()
    })
    fireEvent.press(screen.getByText('Copy / Share'))
    expect(Share.share).toHaveBeenCalled()
    fireEvent.press(screen.getByText('Revoke'))
    await waitFor(() => {
      expect(screen.getByText('Revoke this guest pass?')).toBeTruthy()
    })
    fireEvent.press(screen.getByText('Revoke this guest pass?'))
    await waitFor(() => expect(mockServices.guestPasses.revoke).toHaveBeenCalled())
  })

})