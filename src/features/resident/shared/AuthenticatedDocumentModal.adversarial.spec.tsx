import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { AuthenticatedDocumentModal } from '@/features/resident/shared/AuthenticatedDocumentModal'
import { shareAuthenticatedFile } from '@/features/resident/shared/shareAuthenticatedFile'
import '@/i18n'

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { bezier: () => (t: number) => t, inOut: () => (t: number) => t, ease: (t: number) => t },
  }
})
jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})
jest.mock('expo-blur', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { BlurView: View }
})
jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})

let mockMagic = Uint8Array.from([0x25, 0x50, 0x44, 0x46])
jest.mock('expo-file-system', () => ({
  File: class {
    bytes = jest.fn().mockImplementation(async () => mockMagic)
  },
}))
jest.mock('@/features/resident/shared/shareAuthenticatedFile', () => ({
  shareAuthenticatedFile: jest.fn(),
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

function modal(props: {
  open: boolean
  mimeType: string
  load: () => Promise<string>
  evict: () => Promise<void>
  onClose?: () => void
}) {
  return (
    <AuthenticatedDocumentModal
      open={props.open}
      title="Vault file"
      fileName={props.mimeType.startsWith('image/') ? 'id.png' : 'rent.pdf'}
      mimeType={props.mimeType}
      onClose={props.onClose ?? jest.fn()}
      load={props.load}
      evict={props.evict}
    />
  )
}

describe('AuthenticatedDocumentModal adversarial lifecycle', () => {
  afterEach(async () => {
    await cleanup()
    mockMagic = Uint8Array.from([0x25, 0x50, 0x44, 0x46])
    jest.mocked(shareAuthenticatedFile).mockReset()
  })

  it('renders images in Image and PDFs as a share card without storage keys', async () => {
    mockMagic = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])
    const image = await wrap(
      modal({
        open: true,
        mimeType: 'image/png',
        load: jest.fn().mockResolvedValue('file:///kyc.png'),
        evict: jest.fn(),
      }),
    )
    await waitFor(() => expect(image.getByLabelText('Vault file')).toBeTruthy())
    expect(image.queryByText(/storageKey|receiptStorageKey|presign/i)).toBeNull()
    await cleanup()
    mockMagic = Uint8Array.from([0x25, 0x50, 0x44, 0x46])
    const pdf = await wrap(
      modal({
        open: true,
        mimeType: 'application/pdf',
        load: jest.fn().mockResolvedValue('file:///kyc.pdf'),
        evict: jest.fn(),
      }),
    )
    await waitFor(() => expect(pdf.getByText('rent.pdf')).toBeTruthy())
    expect(pdf.getByText('Open / Share PDF')).toBeTruthy()
    expect(pdf.queryByLabelText('Vault file')).toBeNull()
  })

  it('surfaces share rejection as an alert and evicts on close, unmount, and late download', async () => {
    jest.mocked(shareAuthenticatedFile).mockRejectedValue(new Error('share denied'))
    const evict = jest.fn().mockResolvedValue(undefined)
    const pdf = await wrap(
      modal({
        open: true,
        mimeType: 'application/pdf',
        load: jest.fn().mockResolvedValue('file:///kyc.pdf'),
        evict,
      }),
    )
    await waitFor(() => expect(pdf.getByText('Open / Share PDF')).toBeTruthy())
    await fireEvent.press(pdf.getByText('Open / Share PDF'))
    await waitFor(() => expect(pdf.getByRole('alert')).toBeTruthy())
    await fireEvent.press(pdf.getByLabelText('Close'))
    expect(evict).toHaveBeenCalled()
    await cleanup()

    const unmountEvict = jest.fn().mockResolvedValue(undefined)
    const opened = await wrap(
      modal({
        open: true,
        mimeType: 'application/pdf',
        load: jest.fn().mockResolvedValue('file:///kyc.pdf'),
        evict: unmountEvict,
      }),
    )
    await waitFor(() => expect(opened.getByText('rent.pdf')).toBeTruthy())
    opened.unmount()
    await waitFor(() => expect(unmountEvict).toHaveBeenCalled())

    let resolveLoad: ((uri: string) => void) | undefined
    const lateEvict = jest.fn().mockResolvedValue(undefined)
    const late = await wrap(
      modal({
        open: true,
        mimeType: 'application/pdf',
        load: () =>
          new Promise<string>((resolve) => {
            resolveLoad = resolve
          }),
        evict: lateEvict,
      }),
    )
    await late.rerender(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <ThemeProvider>
          {modal({
            open: false,
            mimeType: 'application/pdf',
            load: jest.fn(),
            evict: lateEvict,
          })}
        </ThemeProvider>
      </SafeAreaProvider>,
    )
    lateEvict.mockClear()
    resolveLoad?.('file:///late-kyc.pdf')
    await waitFor(() => expect(lateEvict).toHaveBeenCalled())
  })
})
