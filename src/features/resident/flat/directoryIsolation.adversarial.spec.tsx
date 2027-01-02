import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { FlatDirectoryPanel } from '@/features/resident/flat/FlatDirectoryPanel'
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

const flat = {
  id: 'flat-1',
  wing: 'B',
  flatNumber: '304',
  occupancyStatus: 'OCCUPIED' as const,
  members: [
    {
      id: 'm-a',
      fullName: 'Asha',
      relation: 'SPOUSE' as const,
      phone: null,
      isPrimaryContact: false,
      isEmergencyContact: false,
    },
    {
      id: 'm-b',
      fullName: 'Kabir',
      relation: 'CHILD' as const,
      phone: null,
      isPrimaryContact: false,
      isEmergencyContact: false,
    },
  ],
  pets: [
    {
      id: 'p-a',
      name: 'Bruno',
      species: 'DOG' as const,
      breed: null,
      vaccinationValidUntil: null,
    },
    {
      id: 'p-b',
      name: 'Mimi',
      species: 'CAT' as const,
      breed: null,
      vaccinationValidUntil: null,
    },
  ],
  emergencyContacts: [
    { id: 'c-a', contactName: 'Ravi', relation: 'Brother', phone: '9000000001' },
    { id: 'c-b', contactName: 'Neha', relation: 'Sister', phone: '9000000002' },
  ],
}

const mockServices = {
  directory: {
    getMyFlat: jest.fn().mockResolvedValue(flat),
    deleteMember: jest.fn(),
    deletePet: jest.fn(),
    deleteEmergencyContact: jest.fn(),
  },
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

describe('Directory per-item isolation', () => {
  afterEach(async () => {
    await cleanup()
    mockServices.directory.getMyFlat = jest.fn().mockResolvedValue(flat)
  })

  it('does not spin sibling rows while member A delete is in flight', async () => {
    mockServices.directory.deleteMember = jest.fn().mockImplementation(() => new Promise(() => undefined))
    const view = await wrap(<FlatDirectoryPanel />)
    await waitFor(() => expect(view.getByText('Asha')).toBeTruthy())
    const removeButtons = view.getAllByLabelText('Remove')
    await fireEvent.press(removeButtons[0]!)
    await fireEvent.press(view.getByLabelText('Confirm remove'))
    await waitFor(() => expect(mockServices.directory.deleteMember).toHaveBeenCalledWith('flat-1', 'm-a'))
    expect(view.getByText('Kabir')).toBeTruthy()
    expect(view.getByText('Mimi')).toBeTruthy()
    expect(view.getByText('Neha')).toBeTruthy()
    const remaining = view.getAllByLabelText('Remove')
    expect(remaining.length).toBeGreaterThanOrEqual(5)
    expect(remaining.some((button) => button.props.accessibilityState?.disabled !== true)).toBe(true)
  })

  it('keeps the list visible and alerts when a delete fails', async () => {
    mockServices.directory.deletePet = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('cannot delete', 409))
    const view = await wrap(<FlatDirectoryPanel />)
    await waitFor(() => expect(view.getByText('Bruno')).toBeTruthy())
    const removeButtons = view.getAllByLabelText('Remove')
    await fireEvent.press(removeButtons[2]!)
    await fireEvent.press(view.getByLabelText('Confirm remove'))
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy())
    expect(view.getByText('Bruno')).toBeTruthy()
    expect(view.getByText('Mimi')).toBeTruthy()
    expect(view.getByText('Asha')).toBeTruthy()
    expect(view.getByText('cannot delete')).toBeTruthy()
  })
})
