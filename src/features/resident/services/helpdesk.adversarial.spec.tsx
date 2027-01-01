import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { HelpdeskPhotoModal } from '@/features/resident/services/HelpdeskPhotoModal'
import { RaiseTicketScreen } from '@/features/resident/services/RaiseTicketScreen'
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

jest.mock('@/features/guard/PhotoCaptureModal', () => {
  const ReactLib = require('react') as typeof import('react')
  const { Pressable, Text } = require('react-native') as typeof import('react-native')
  return {
    PhotoCaptureModal: ({
      open,
      onCaptured,
    }: {
      open: boolean
      onCaptured: (uri: string) => void
    }) =>
      open
        ? ReactLib.createElement(
            Pressable,
            { accessibilityLabel: 'capture-photo', onPress: () => onCaptured('file:///shot.jpg') },
            ReactLib.createElement(Text, null, 'capture-photo'),
          )
        : null,
  }
})

const mockServices = {
  helpdesk: {
    listTickets: jest.fn(),
    uploadPhoto: jest.fn(),
    createTicket: jest.fn(),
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

describe('Helpdesk adversarial cases', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('never creates a ticket when photo upload fails and preserves typed fields', async () => {
    mockServices.helpdesk.uploadPhoto = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('upload failed', 500))
    mockServices.helpdesk.createTicket = jest.fn()
    const view = await wrap(<RaiseTicketScreen />)
    await fireEvent.changeText(view.getByLabelText('Short title'), 'Leaking tap')
    await fireEvent.changeText(view.getByLabelText('Describe the issue'), 'Dripping all night')
    await fireEvent.press(view.getByText('Take photo'))
    await fireEvent.press(view.getByLabelText('capture-photo'))
    await fireEvent.press(view.getByLabelText('Submit complaint'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(mockServices.helpdesk.createTicket).not.toHaveBeenCalled()
    expect(view.getByDisplayValue('Leaking tap')).toBeTruthy()
    expect(view.getByDisplayValue('Dripping all night')).toBeTruthy()
  })

  it('loads photos through the authenticated cache and evicts on close and unmount', async () => {
    const loadPhoto = jest.fn().mockResolvedValue('file:///cached.jpg')
    const evictPhoto = jest.fn().mockResolvedValue(undefined)
    const view = await wrap(
      <HelpdeskPhotoModal
        open
        ticketId="t-photo"
        kind="issue"
        onClose={jest.fn()}
        loadPhoto={loadPhoto}
        evictPhoto={evictPhoto}
      />,
    )
    await waitFor(() => expect(loadPhoto).toHaveBeenCalledWith('t-photo', 'issue'))
    expect(view.queryByText(/helpdesk-photos|issuePhotoKey|presign/i)).toBeNull()
    await fireEvent.press(view.getByLabelText('Close'))
    await waitFor(() => expect(evictPhoto).toHaveBeenCalledWith('t-photo', 'issue'))
    await cleanup()
    const again = await wrap(
      <HelpdeskPhotoModal
        open
        ticketId="t-photo"
        kind="resolution"
        onClose={jest.fn()}
        loadPhoto={loadPhoto}
        evictPhoto={evictPhoto}
      />,
    )
    await waitFor(() => expect(loadPhoto).toHaveBeenCalledWith('t-photo', 'resolution'))
    again.unmount()
    await waitFor(() => expect(evictPhoto).toHaveBeenCalledWith('t-photo', 'resolution'))
  })
})
