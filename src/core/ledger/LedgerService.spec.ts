import { LedgerService } from '@/core/ledger/LedgerService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const bill = {
  id: '11111111-1111-4111-8111-111111111111',
  flatId: '22222222-2222-4222-8222-222222222222',
  wing: 'B',
  flatNumber: '304',
  billingPeriod: '2026-11',
  amountPaise: 450000,
  paidPaise: 450000,
  dueDate: '2026-11-15',
  status: 'PAID' as const,
  paymentRef: null,
  paidAt: '2026-11-10T00:00:00.000Z',
  notes: null,
  createdAt: '2026-11-01T00:00:00.000Z',
}

const noc = {
  id: '33333333-3333-4333-8333-333333333333',
  nocNumber: 'NOC-2026-001',
  flatId: bill.flatId,
  wing: 'B',
  flatNumber: '304',
  purpose: 'Sale deed',
  issuedAt: '2026-12-28T00:00:00.000Z',
}

const expense = {
  id: '44444444-4444-4444-8444-444444444444',
  title: 'Lift AMC',
  category: 'VENDOR_AMC' as const,
  vendorName: 'Apex Elevators',
  amountPaise: 4500000,
  expenseDate: '2026-12-01',
  paymentMode: 'UPI' as const,
  referenceNumber: null,
  hasReceipt: true,
  createdAt: '2026-12-01T00:00:00.000Z',
}

const sessionStore = {
  loadSocietyConfig: jest.fn().mockResolvedValue({
    baseUrl: 'https://api.example.com',
    societyCode: 'D',
    societyName: 'D',
    defaultLocale: 'en',
    selfRegistrationEnabled: true,
  }),
} as unknown as IAuthSessionStore

const mediaCache: IAuthenticatedMediaCache = {
  resolveAuthenticatedUri: jest.fn().mockResolvedValue('file:///receipt.bin'),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

function build(http: IHttpClient): LedgerService {
  return new LedgerService(http, sessionStore, mediaCache)
}

describe('LedgerService', () => {
  it('parses my-flat ledger totals, bills, and NOCs', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        totalBilledPaise: 450000,
        totalPaidPaise: 450000,
        outstandingPaise: 0,
        bills: [bill],
        nocs: [noc],
      }),
    }
    const ledger = await build(http).getMyFlatLedger()
    expect(ledger.outstandingPaise).toBe(0)
    expect(ledger.nocs[0]?.nocNumber).toBe('NOC-2026-001')
    expect(http.request).toHaveBeenCalledWith('/api/v1/ledger/my-flat')
  })

  it('loads society summary and expenses with hasReceipt and no storage key', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({
          totalCollectedPaise: 10000000,
          totalExpensesPaise: 4500000,
          netBalancePaise: 5500000,
        })
        .mockResolvedValueOnce({ data: [expense], version: '0.9.0' }),
    }
    const service = build(http)
    const summary = await service.getSummary('2026-12')
    expect(summary.netBalancePaise).toBe(5500000)
    const rows = await service.listExpenses({ month: '2026-12' })
    expect(rows[0]?.hasReceipt).toBe(true)
    expect(rows[0]).not.toHaveProperty('receiptStorageKey')
    expect(http.request).toHaveBeenNthCalledWith(1, '/api/v1/ledger/summary?month=2026-12')
    expect(http.request).toHaveBeenNthCalledWith(2, '/api/v1/ledger/expenses?month=2026-12')
  })

  it('never calls the defaulters endpoint and propagates errors', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE')),
    }
    const service = build(http)
    await expect(service.getMyFlatLedger()).rejects.toMatchObject({ code: 'OFFLINE' })
    const paths = (http.request as jest.Mock).mock.calls.map((call) => String(call[0]))
    expect(paths.some((path) => path.includes('/defaulters'))).toBe(false)
    expect(service.getExpenseReceiptPath(expense.id)).toBe(
      `/api/v1/ledger/expenses/${expense.id}/receipt`,
    )
  })

  it('evicts a cached receipt after preview', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const service = build(http)
    await service.fetchReceiptUri(expense.id)
    await service.evictReceipt(expense.id)
    expect(mediaCache.evict).toHaveBeenCalled()
  })

  it('rejects expense payloads that leak receiptStorageKey', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        data: [{ ...expense, receiptStorageKey: 'minio/secret' }],
      }),
    }
    await expect(build(http).listExpenses()).rejects.toThrow()
  })
})
