import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { AddLeaseScreen } from '@/features/resident/flat/AddLeaseScreen'
import { UploadKycScreen } from '@/features/resident/flat/UploadKycScreen'
import { pickKycDocument } from '@/features/resident/flat/kycFilePick'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { KYC_MAX_BYTES } from '@/core/kyc/kycSchemas'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}))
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
jest.mock('@/features/guard/PhotoCaptureModal', () => ({ PhotoCaptureModal: () => null }))
jest.mock('@/features/resident/flat/kycFilePick', () => ({
  isAllowedKycMime: (mime: string) =>
    ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(mime),
  pickKycDocument: jest.fn(),
}))
jest.mock('expo-file-system', () => ({ File: class { size = 12 } }))

const mockServices = {
  kyc: {
    listLeases: jest.fn().mockResolvedValue([]),
    createLease: jest.fn(),
    uploadDocument: jest.fn(),
  },
  photoCompression: { compressImageForUpload: jest.fn() },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({ useServices: () => mockServices }))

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

describe('KYC screens adversarial boundaries', () => {
  afterEach(async () => {
    await cleanup()
    jest.clearAllMocks()
    mockServices.kyc.listLeases = jest.fn().mockResolvedValue([])
  })

  it('rejects inverted lease dates without calling createLease and keeps field values', async () => {
    const view = await wrap(<AddLeaseScreen />)
    await fireEvent.changeText(view.getByLabelText('Tenant full name'), 'Riya')
    await fireEvent.changeText(view.getByLabelText('Tenant phone'), '9000000000')
    await fireEvent.changeText(view.getByLabelText('Lease start (YYYY-MM-DD)'), '2026-12-31')
    await fireEvent.changeText(view.getByLabelText('Lease end (YYYY-MM-DD)'), '2026-01-01')
    await fireEvent.press(view.getByText('Save'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(mockServices.kyc.createLease).not.toHaveBeenCalled()
    expect(view.getByDisplayValue('Riya')).toBeTruthy()
    expect(view.getByDisplayValue('2026-12-31')).toBeTruthy()
  })

  it('surfaces backend lease errors as alerts', async () => {
    mockServices.kyc.createLease = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('lease overlap', 409))
    const view = await wrap(<AddLeaseScreen />)
    await fireEvent.changeText(view.getByLabelText('Tenant full name'), 'Riya')
    await fireEvent.changeText(view.getByLabelText('Tenant phone'), '9000000000')
    await fireEvent.changeText(view.getByLabelText('Lease start (YYYY-MM-DD)'), '2026-01-01')
    await fireEvent.changeText(view.getByLabelText('Lease end (YYYY-MM-DD)'), '2026-12-31')
    await fireEvent.press(view.getByText('Save'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(view.getByText('lease overlap')).toBeTruthy()
  })

  it('blocks oversized KYC files client-side and preserves selections after 400/413', async () => {
    jest.mocked(pickKycDocument).mockResolvedValueOnce({
      uri: 'file:///huge.pdf',
      fileName: 'huge.pdf',
      mimeType: 'application/pdf',
      sizeBytes: KYC_MAX_BYTES + 1,
    })
    const view = await wrap(<UploadKycScreen />)
    await fireEvent.press(view.getByText('Owner ID proof'))
    await fireEvent.press(view.getByText('Pick PDF / Image'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(mockServices.kyc.uploadDocument).not.toHaveBeenCalled()
    await cleanup()

    jest.mocked(pickKycDocument).mockResolvedValue({
      uri: 'file:///id.pdf',
      fileName: 'id.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12,
    })
    mockServices.kyc.uploadDocument = jest
      .fn()
      .mockRejectedValueOnce(new ApiRequestError('bad type', 400, 'UNSUPPORTED_MEDIA'))
      .mockRejectedValueOnce(new ApiRequestError('too large', 413, 'FILE_TOO_LARGE'))
    const retry = await wrap(<UploadKycScreen />)
    await fireEvent.press(retry.getByText('Owner ID proof'))
    await fireEvent.press(retry.getByText('Pick PDF / Image'))
    await waitFor(() => expect(retry.getByText('id.pdf')).toBeTruthy())
    await fireEvent.press(retry.getByText('Upload'))
    await waitFor(() => expect(retry.getByRole('alert')).toBeTruthy())
    expect(retry.getByText('id.pdf')).toBeTruthy()
    expect(retry.getByText('Owner ID proof')).toBeTruthy()
    await fireEvent.press(retry.getByText('Upload'))
    await waitFor(() => expect(mockServices.kyc.uploadDocument).toHaveBeenCalledTimes(2))
    expect(retry.getByText('id.pdf')).toBeTruthy()
  })
})
