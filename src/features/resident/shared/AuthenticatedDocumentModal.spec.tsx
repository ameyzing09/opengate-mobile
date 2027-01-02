import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { AuthenticatedDocumentModal } from '@/features/resident/shared/AuthenticatedDocumentModal'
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

jest.mock('expo-file-system', () => ({
  File: class {
    bytes = jest.fn().mockResolvedValue(Uint8Array.from([0x25, 0x50, 0x44, 0x46]))
  },
}))

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(false),
  shareAsync: jest.fn(),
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

describe('AuthenticatedDocumentModal', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('loads on open and evicts the cached file on close', async () => {
    const load = jest.fn().mockResolvedValue('file:///kyc.bin')
    const evict = jest.fn().mockResolvedValue(undefined)
    const onClose = jest.fn()
    const view = await wrap(
      <AuthenticatedDocumentModal
        open
        title="KYC document"
        fileName="rent.pdf"
        mimeType="application/pdf"
        onClose={onClose}
        load={load}
        evict={evict}
      />,
    )
    await waitFor(() => expect(view.getByText('rent.pdf')).toBeTruthy())
    await fireEvent.press(view.getByLabelText('Close'))
    expect(evict).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('renders a retry alert when the download fails', async () => {
    const view = await wrap(
      <AuthenticatedDocumentModal
        open
        title="KYC document"
        fileName="rent.pdf"
        mimeType="application/pdf"
        onClose={jest.fn()}
        load={jest.fn().mockRejectedValue(new Error('offline'))}
        evict={jest.fn()}
      />,
    )
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(view.getByText('Try again')).toBeTruthy()
  })
})
