import React from 'react'
import { cleanup, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { FlatDirectoryPanel } from '@/features/resident/flat/FlatDirectoryPanel'
import { FamilyInvitePanel } from '@/features/resident/flat/FamilyInvitePanel'
import { TenantKycPanel } from '@/features/resident/flat/TenantKycPanel'
import { MyDuesPanel } from '@/features/resident/accounts/MyDuesPanel'
import { SocietyFinancesPanel } from '@/features/resident/accounts/SocietyFinancesPanel'
import { SocietyDocsPanel } from '@/features/resident/accounts/SocietyDocsPanel'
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
    useAnimatedProps: () => ({}),
    useReducedMotion: () => true,
    withSpring: (v: number) => v,
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { bezier: () => (t: number) => t, inOut: () => (t: number) => t, ease: (t: number) => t },
  }
})
jest.mock('@/design-system/motion', () => ({
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
  TIMING: { reveal: { duration: 1, bezier: [0, 0, 1, 1] } },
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
jest.mock('expo-file-system', () => ({
  File: class {
    bytes = jest.fn().mockResolvedValue(Uint8Array.from([0x25, 0x50, 0x44, 0x46]))
  },
}))

const mockServices = {
  directory: {
    getMyFlat: jest.fn().mockResolvedValue({
      id: 'flat-1',
      wing: 'B',
      flatNumber: '304',
      occupancyStatus: 'OCCUPIED',
      members: [],
      pets: [],
      emergencyContacts: [],
    }),
  },
  familyInvites: { list: jest.fn().mockResolvedValue([]), create: jest.fn(), revoke: jest.fn() },
  kyc: {
    listLeases: jest.fn().mockResolvedValue([]),
    listDocuments: jest.fn().mockResolvedValue([]),
    fetchDocumentUri: jest.fn(),
    evictDocument: jest.fn(),
  },
  ledger: {
    getMyFlatLedger: jest.fn().mockResolvedValue({
      totalBilledPaise: 0,
      totalPaidPaise: 0,
      outstandingPaise: 0,
      bills: [],
      nocs: [],
    }),
    getSummary: jest.fn().mockResolvedValue({
      totalCollectedPaise: 0,
      totalExpensesPaise: 0,
      netBalancePaise: 0,
    }),
    listExpenses: jest.fn().mockResolvedValue([]),
    fetchReceiptUri: jest.fn(),
    evictReceipt: jest.fn(),
  },
  handover: {
    listPublicDocuments: jest.fn().mockResolvedValue([]),
    fetchDocumentUri: jest.fn(),
    evictDocument: jest.fn(),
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

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 40))
}

async function assertSettled(mockFn: jest.Mock, max: number): Promise<void> {
  await settle()
  const calls = mockFn.mock.calls.length
  await settle()
  expect(mockFn.mock.calls.length).toBe(calls)
  expect(calls).toBeLessThanOrEqual(max)
}

describe('Slice 3B useFocusEffect does not refetch forever', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('bounds directory, family invite, and KYC fetches after settle', async () => {
    const directory = await wrap(<FlatDirectoryPanel />)
    await waitFor(() => expect(directory.getByText('Flat B-304')).toBeTruthy())
    await assertSettled(mockServices.directory.getMyFlat as jest.Mock, 4)
    await cleanup()
    const family = await wrap(<FamilyInvitePanel />)
    await waitFor(() => expect(family.getByText('Generate family code')).toBeTruthy())
    await assertSettled(mockServices.familyInvites.list as jest.Mock, 4)
    await cleanup()
    const kyc = await wrap(<TenantKycPanel />)
    await waitFor(() => expect(kyc.getByText('No tenant leases on file.')).toBeTruthy())
    await assertSettled(mockServices.kyc.listLeases as jest.Mock, 4)
  })

  it('bounds dues, finances, and docs fetches after settle', async () => {
    const dues = await wrap(<MyDuesPanel />)
    await waitFor(() => expect(dues.getByText('All dues cleared')).toBeTruthy())
    await assertSettled(mockServices.ledger.getMyFlatLedger as jest.Mock, 4)
    await cleanup()
    const finances = await wrap(<SocietyFinancesPanel />)
    await waitFor(() => expect(finances.getByText(/Total collected/)).toBeTruthy())
    await assertSettled(mockServices.ledger.getSummary as jest.Mock, 4)
    await cleanup()
    const docs = await wrap(<SocietyDocsPanel />)
    await waitFor(() => expect(docs.getByText('No documents uploaded yet.')).toBeTruthy())
    await assertSettled(mockServices.handover.listPublicDocuments as jest.Mock, 4)
  })
})
