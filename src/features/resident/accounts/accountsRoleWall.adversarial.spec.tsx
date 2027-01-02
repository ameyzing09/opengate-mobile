import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { cleanup, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { SocietyFinancesPanel } from '@/features/resident/accounts/SocietyFinancesPanel'
import { SocietyDocsPanel } from '@/features/resident/accounts/SocietyDocsPanel'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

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

const mockServices = {
  ledger: {
    getSummary: jest.fn().mockResolvedValue({
      totalCollectedPaise: 10000000,
      totalExpensesPaise: 4500000,
      netBalancePaise: 5500000,
    }),
    listExpenses: jest.fn().mockResolvedValue([
      { id: 'exp-1', title: 'Lift AMC', category: 'VENDOR_AMC', vendorName: 'Apex Elevators', amountPaise: 4500000, expenseDate: '2026-12-01', paymentMode: 'UPI', referenceNumber: null, hasReceipt: true, createdAt: '2026-12-01T00:00:00.000Z' },
      { id: 'exp-2', title: 'Garden soil', category: 'OTHER', vendorName: 'Green Co', amountPaise: 125050, expenseDate: '2026-12-02', paymentMode: 'CASH', referenceNumber: null, hasReceipt: false, createdAt: '2026-12-02T00:00:00.000Z' },
    ]),
    fetchReceiptUri: jest.fn(),
    evictReceipt: jest.fn(),
  },
  handover: {
    listPublicDocuments: jest.fn().mockResolvedValue([
      { id: 'doc-1', title: 'Society bylaws', category: 'BYLAWS', visibility: 'PUBLIC', fileName: 'bylaws.pdf', mimeType: 'application/pdf', sizeBytes: 12, notes: null, documentDate: '2026-04-01', isArchived: false, createdAt: '2026-04-01T00:00:00.000Z' },
      { id: 'doc-2', title: 'Secret bank statement', category: 'BANK_STATEMENT', visibility: 'COMMITTEE_ONLY', fileName: 'bank.pdf', mimeType: 'application/pdf', sizeBytes: 12, notes: null, documentDate: '2026-04-01', isArchived: false, createdAt: '2026-04-01T00:00:00.000Z' },
      { id: 'doc-3', title: 'Archived minutes', category: 'AGM_MINUTES', visibility: 'PUBLIC', fileName: 'agm.pdf', mimeType: 'application/pdf', sizeBytes: 12, notes: null, documentDate: '2025-04-01', isArchived: true, createdAt: '2025-04-01T00:00:00.000Z' },
    ]),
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

const ROOT = path.join(__dirname, '../../../..')
const SLICE_3B = [
  'src/core/directory',
  'src/core/kyc',
  'src/core/ledger',
  'src/core/handover',
  'src/core/onboarding/FamilyInviteService.ts',
  'src/features/resident/flat',
  'src/features/resident/accounts',
  'src/features/resident/shared/AuthenticatedDocumentModal.tsx',
]

function walk(target: string): string[] {
  const full = path.join(ROOT, target)
  if (!fs.existsSync(full)) return []
  if (fs.statSync(full).isFile()) return [full]
  const out: string[] = []
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const next = path.join(full, entry.name)
    if (entry.isDirectory()) out.push(...walk(path.relative(ROOT, next)))
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.spec\./.test(entry.name)) out.push(next)
  }
  return out
}

describe('Slice 3B accounts role wall', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('never references defaulters, billing generation, expense creation, or KYC review', () => {
    const banned =
      /\/api\/v1\/ledger\/defaulters|\/api\/v1\/kyc\/(?:leases|documents)\/[^'"\s]+\/review|createExpense|generateBills|billing\/generate/
    for (const file of SLICE_3B.flatMap(walk)) {
      expect(fs.readFileSync(file, 'utf8')).not.toMatch(banned)
    }
  })

  it('shows View receipt only when hasReceipt is true and never renders defaulter UI', async () => {
    const view = await wrap(<SocietyFinancesPanel />)
    await waitFor(() => expect(view.getByText('Apex Elevators')).toBeTruthy())
    expect(view.getByText('Green Co')).toBeTruthy()
    expect(view.getAllByText('View receipt')).toHaveLength(1)
    expect(view.queryByText(/defaulter/i)).toBeNull()
    expect(view.queryByText(/receiptStorageKey|storageKey|presign/i)).toBeNull()
  })

  it('never renders COMMITTEE_ONLY or archived society docs from a mixed payload', async () => {
    const view = await wrap(<SocietyDocsPanel />)
    await waitFor(() => expect(view.getByText('Society bylaws')).toBeTruthy())
    expect(view.queryByText('Secret bank statement')).toBeNull()
    expect(view.queryByText('Archived minutes')).toBeNull()
  })
})
