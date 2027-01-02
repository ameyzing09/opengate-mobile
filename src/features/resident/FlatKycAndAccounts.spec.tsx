import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { ResidentCommunityTab } from '@/features/resident/community/ResidentCommunityTab'
import { FamilyInvitePanel } from '@/features/resident/flat/FamilyInvitePanel'
import { MyDuesPanel } from '@/features/resident/accounts/MyDuesPanel'
import { SocietyFinancesPanel } from '@/features/resident/accounts/SocietyFinancesPanel'
import { SocietyDocsPanel } from '@/features/resident/accounts/SocietyDocsPanel'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

const mockPush = jest.fn()

jest.mock('expo-router', () => {
  const ReactLib = require('react') as typeof import('react')
  return {
    router: { push: (...args: unknown[]) => mockPush(...args), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
    useRouter: () => ({ push: (...args: unknown[]) => mockPush(...args), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      ReactLib.useEffect(() => {
        const cleanup = effect()
        return typeof cleanup === 'function' ? cleanup : undefined
      }, [effect])
    },
    useLocalSearchParams: () => ({}),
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
  hapticWarning: jest.fn(),
  hapticSelection: jest.fn(),
}))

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

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(false),
  shareAsync: jest.fn(),
}))

const mockServices = {
  notices: { list: jest.fn().mockResolvedValue([]), markRead: jest.fn() },
  polls: { list: jest.fn().mockResolvedValue([]), vote: jest.fn() },
  helpdesk: { listTickets: jest.fn().mockResolvedValue([]) },
  directory: {
    getMyFlat: jest.fn().mockResolvedValue({
      id: 'flat-1',
      wing: 'B',
      flatNumber: '304',
      occupancyStatus: 'OCCUPIED',
      members: [{ id: 'm1' }],
      pets: [],
      emergencyContacts: [],
    }),
  },
  familyInvites: {
    list: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({
      id: 'inv-1',
      rawCode: 'ABCD2345',
      familyQrPayload: 'OPENGATE:FAMILY:v1:abc',
      maxUses: 4,
      expiresAt: '2026-01-03T00:00:00.000Z',
    }),
    revoke: jest.fn(),
  },
  ledger: {
    getMyFlatLedger: jest.fn().mockResolvedValue({
      totalBilledPaise: 0,
      totalPaidPaise: 0,
      outstandingPaise: 0,
      bills: [],
      nocs: [
        {
          id: 'noc-1',
          nocNumber: 'NOC-2026-001',
          flatId: 'flat-1',
          wing: 'B',
          flatNumber: '304',
          purpose: 'Sale deed',
          issuedAt: '2026-12-28T00:00:00.000Z',
        },
      ],
    }),
    getSummary: jest.fn().mockResolvedValue({
      totalCollectedPaise: 10000000,
      totalExpensesPaise: 4500000,
      netBalancePaise: 5500000,
    }),
    listExpenses: jest.fn().mockResolvedValue([
      {
        id: 'exp-1',
        title: 'Lift AMC',
        category: 'VENDOR_AMC',
        vendorName: 'Apex Elevators',
        amountPaise: 4500000,
        expenseDate: '2026-12-01',
        paymentMode: 'UPI',
        referenceNumber: null,
        hasReceipt: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ]),
    fetchReceiptUri: jest.fn(),
    evictReceipt: jest.fn(),
  },
  handover: {
    listPublicDocuments: jest.fn().mockResolvedValue([
      {
        id: 'doc-1',
        title: 'Society bylaws',
        category: 'BYLAWS',
        visibility: 'PUBLIC',
        fileName: 'bylaws.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 12,
        notes: 'Updated',
        documentDate: '2026-04-01',
        isArchived: false,
        createdAt: '2026-04-01T00:00:00.000Z',
      },
    ]),
    fetchDocumentUri: jest.fn(),
    evictDocument: jest.fn(),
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

describe('Slice 3B flat KYC and accounts', () => {
  afterEach(async () => {
    await cleanup()
    mockPush.mockReset()
  })

  it('navigates from the community hub to all four destinations', async () => {
    const view = await wrap(<ResidentCommunityTab />)
    await waitFor(() => expect(view.getByText('Notices & polls')).toBeTruthy())
    await fireEvent.press(view.getByText('Notices & polls'))
    await fireEvent.press(view.getByText('Society services'))
    await fireEvent.press(view.getByText('My flat & KYC'))
    await fireEvent.press(view.getByText('Accounts & society docs'))
    expect(mockPush).toHaveBeenCalledWith('/(resident)/notices-polls')
    expect(mockPush).toHaveBeenCalledWith('/(resident)/services')
    expect(mockPush).toHaveBeenCalledWith('/(resident)/my-flat')
    expect(mockPush).toHaveBeenCalledWith('/(resident)/accounts-docs')
  })

  it('renders a FAMILY QR payload after generating a code', async () => {
    const view = await wrap(<FamilyInvitePanel />)
    await waitFor(() => expect(view.getByText('Generate family code')).toBeTruthy())
    await fireEvent.press(view.getByText('Generate family code'))
    await waitFor(() => expect(view.getByText('ABCD2345')).toBeTruthy())
    expect(mockServices.familyInvites.create).toHaveBeenCalled()
  })

  it('renders the ₹0 settled hero and NOCs on My Dues', async () => {
    const view = await wrap(<MyDuesPanel />)
    await waitFor(() => expect(view.getByText('₹0')).toBeTruthy())
    expect(view.getByText('All dues cleared')).toBeTruthy()
    expect(view.getByText('NOC-2026-001')).toBeTruthy()
  })

  it('renders society finance totals and no defaulter UI', async () => {
    const view = await wrap(<SocietyFinancesPanel />)
    await waitFor(() => expect(view.getByText(/Total collected/)).toBeTruthy())
    expect(view.getByText(/₹1,00,000/)).toBeTruthy()
    expect(view.queryByText('Defaulters')).toBeNull()
    expect(view.queryByText(/defaulter/i)).toBeNull()
  })

  it('renders PUBLIC society docs', async () => {
    const view = await wrap(<SocietyDocsPanel />)
    await waitFor(() => expect(view.getByText('Society bylaws')).toBeTruthy())
    expect(view.getAllByText('Bylaws').length).toBeGreaterThan(0)
  })

  it('renders role=alert error states', async () => {
    mockServices.ledger.getMyFlatLedger = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE'))
    const dues = await wrap(<MyDuesPanel />)
    await waitFor(() => expect(dues.getByRole('alert')).toBeTruthy())
    await cleanup()
    mockServices.ledger.getSummary = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE'))
    mockServices.ledger.listExpenses = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE'))
    const finances = await wrap(<SocietyFinancesPanel />)
    await waitFor(() => expect(finances.getByRole('alert')).toBeTruthy())
    await cleanup()
    mockServices.handover.listPublicDocuments = jest
      .fn()
      .mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE'))
    const docs = await wrap(<SocietyDocsPanel />)
    await waitFor(() => expect(docs.getByRole('alert')).toBeTruthy())
  })
})
