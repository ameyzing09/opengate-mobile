import React from 'react'
import { Share } from 'react-native'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { GuardDailyHelpPanel } from '@/features/guard/tools/GuardDailyHelpPanel'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { GuestPassCard } from '@/features/resident/passes/GuestPassCard'
import { shareGuestPass } from '@/features/resident/passes/shareGuestPass'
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

jest.mock('@/design-system/primitives/OfflineQrCode', () => {
  const { Pressable } = require('react-native') as typeof import('react-native')
  return {
    OfflineQrCode: ({
      accessibilityLabel,
      onPress,
    }: {
      accessibilityLabel: string
      onPress?: () => void
    }) => <Pressable accessibilityLabel={accessibilityLabel} onPress={onPress} />,
  }
})

jest.mock('@/design-system/primitives/Skeleton', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { SkeletonList: () => <View />, SkeletonCard: () => <View /> }
})

jest.mock('@gorhom/bottom-sheet', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: View,
    BottomSheetBackdrop: View,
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

const mockSharingAvailable = jest.fn()
const mockShareAsync = jest.fn()
jest.mock('expo-sharing', () => ({
  isAvailableAsync: () => mockSharingAvailable(),
  shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}))

const mockWrittenFiles: Record<string, string> = {}
let mockLastWrite = ''
jest.mock('expo-file-system', () => {
  class File {
    uri: string
    exists = false
    constructor(base: unknown, name: string) {
      this.uri = `${String(base)}/${name}`
    }
    create() {
      this.exists = true
    }
    delete() {
      this.exists = false
      delete mockWrittenFiles[this.uri]
    }
    async write(content: string) {
      mockWrittenFiles[this.uri] = content
      mockLastWrite = content
      this.exists = true
    }
  }
  return { File, Paths: { cache: 'file:///cache' }, Directory: class Directory {} }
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

async function renderScreen(node: React.ReactElement) {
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
    mockSharingAvailable.mockResolvedValue(false)
    mockShareAsync.mockResolvedValue(undefined)
    for (const key of Object.keys(mockWrittenFiles)) delete mockWrittenFiles[key]
    mockLastWrite = ''
  })

  afterEach(async () => {
    await cleanup()
  })

  it('shows guard daily help role=alert on API failure without phone numbers', async () => {
    mockServices.dailyHelp.list.mockResolvedValue([])
    mockServices.dailyHelp.checkInOut.mockRejectedValue(new Error('Invalid PIN'))
    const view = await renderScreen(<GuardDailyHelpPanel />)
    await waitFor(() => expect(mockServices.dailyHelp.list).toHaveBeenCalled())
    expect(view.getByText('Scan QR or re-enter staff PIN to check out.')).toBeTruthy()
    const emptyPin = view.getByLabelText('6-digit staff PIN')
    const emptyFlat = Array.isArray(emptyPin.props.style)
      ? Object.assign({}, ...emptyPin.props.style.flat(Infinity).filter(Boolean))
      : emptyPin.props.style
    expect(emptyFlat.letterSpacing ?? 0).toBe(0)
    await act(async () => {
      fireEvent.changeText(view.getByLabelText('6-digit staff PIN'), '123456')
    })
    await act(async () => {
      fireEvent.press(view.getByLabelText('Check in / out'))
    })
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(view.queryByText(/\+91/)).toBeNull()
  })

  it('renders resident pass OTP, share action, and two-tap revoke', async () => {
    const view = await renderScreen(
      <GuestPassCard pass={pass} societyName="Demo Society" flatLabel="B-304" onRevoked={jest.fn()} />,
    )
    await waitFor(() => {
      expect(view.getByText('482913')).toBeTruthy()
    })
    await fireEvent.press(view.getByText('Copy / Share'))
    await waitFor(() => expect(Share.share).toHaveBeenCalled())
    await fireEvent.press(view.getByText('Revoke'))
    await waitFor(() => {
      expect(view.getByText('Revoke this guest pass?')).toBeTruthy()
    })
    await fireEvent.press(view.getByText('Revoke this guest pass?'))
    await waitFor(() => expect(mockServices.guestPasses.revoke).toHaveBeenCalled())
  })

  it('renders tappable QR, Share, and Revoke on ACTIVE and UPCOMING passes', async () => {
    const onOpenQr = jest.fn()
    const view = await renderScreen(
      <GuestPassCard
        pass={pass}
        societyName="Demo Society"
        flatLabel="B-304"
        onRevoked={jest.fn()}
        onOpenQr={onOpenQr}
      />,
    )
    await fireEvent.press(view.getByLabelText('Guest pass QR code'))
    expect(onOpenQr).toHaveBeenCalledTimes(1)
    expect(view.getByText('Copy / Share')).toBeTruthy()
    expect(view.getByText('Revoke')).toBeTruthy()

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <GuestPassCard
            pass={{ ...pass, status: 'UPCOMING' }}
            societyName="Demo Society"
            flatLabel="B-304"
            onRevoked={jest.fn()}
            onOpenQr={onOpenQr}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    )
    expect(view.getByLabelText('Guest pass QR code')).toBeTruthy()
    expect(view.getByText('Copy / Share')).toBeTruthy()
    expect(view.getByText('Revoke')).toBeTruthy()
  })

  it('hides Share and scannable QR on REVOKED, USED, and EXPIRED passes', async () => {
    const view = await renderScreen(
      <GuestPassCard
        pass={{ ...pass, status: 'REVOKED' }}
        societyName="Demo Society"
        flatLabel="B-304"
        onRevoked={jest.fn()}
        onOpenQr={jest.fn()}
      />,
    )
    expect(view.getByText('Maya')).toBeTruthy()
    expect(view.queryByText('Copy / Share')).toBeNull()
    expect(view.queryByText('Revoke')).toBeNull()
    expect(view.queryByLabelText('Guest pass QR code')).toBeNull()
    for (const status of ['USED', 'EXPIRED'] as const) {
      await view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <ThemeProvider>
            <GuestPassCard
              pass={{ ...pass, status }}
              societyName="Demo Society"
              flatLabel="B-304"
              onRevoked={jest.fn()}
              onOpenQr={jest.fn()}
            />
          </ThemeProvider>
        </SafeAreaProvider>,
      )
      await waitFor(() => {
        expect(view.getByText('Maya')).toBeTruthy()
      })
      expect(view.queryByText('Copy / Share')).toBeNull()
      expect(view.queryByText('Revoke')).toBeNull()
      expect(view.queryByLabelText('Guest pass QR code')).toBeNull()
    }
  })

  it('shares a PNG via expo-sharing when toDataURL is present', async () => {
    mockSharingAvailable.mockResolvedValue(true)
    const svgRef = {
      toDataURL: (cb: (raw: string) => void) => cb('abc\ndef'),
    }
    await shareGuestPass({
      passId: pass.id,
      title: 'OpenGate guest pass',
      message: 'OTP 482913',
      dialogTitle: 'OpenGate guest pass',
      svgRef,
    })
    expect(mockShareAsync).toHaveBeenCalledWith(
      'file:///cache/opengate-pass-33333333-3333-4333-8333-333333333333.png',
      expect.objectContaining({ mimeType: 'image/png', UTI: 'public.png' }),
    )
    expect(mockLastWrite).toBe('abcdef')
    expect(Share.share).not.toHaveBeenCalled()
  })

  it('falls back to Share.share when toDataURL is unavailable', async () => {
    mockSharingAvailable.mockResolvedValue(true)
    await shareGuestPass({
      passId: pass.id,
      title: 'OpenGate guest pass',
      message: 'OTP 482913',
      dialogTitle: 'OpenGate guest pass',
      svgRef: null,
    })
    expect(mockShareAsync).not.toHaveBeenCalled()
    expect(Share.share).toHaveBeenCalledWith({
      title: 'OpenGate guest pass',
      message: 'OTP 482913',
    })
  })
})