import { wrappedListSchema } from '@/core/http/wrappedListSchema'
import { authenticatedRemoteUrl } from '@/core/http/authenticatedRemoteUrl'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  ledgerSummarySchema,
  myFlatLedgerSchema,
  societyExpenseSchema,
  type ExpenseListParams,
  type LedgerSummary,
  type MyFlatLedger,
  type SocietyExpense,
} from '@/core/ledger/ledgerSchemas'

const expenseListSchema = wrappedListSchema(societyExpenseSchema)

export class LedgerService {
  private readonly remoteById = new Map<string, string>()

  constructor(
    private readonly http: IHttpClient,
    private readonly sessionStore: IAuthSessionStore,
    private readonly mediaCache: IAuthenticatedMediaCache,
  ) {}

  async getMyFlatLedger(): Promise<MyFlatLedger> {
    const raw = await this.http.request<unknown>('/api/v1/ledger/my-flat')
    return myFlatLedgerSchema.parse(raw)
  }

  async getSummary(month?: string): Promise<LedgerSummary> {
    const trimmed = month?.trim()
    const qs = trimmed ? `?month=${encodeURIComponent(trimmed)}` : ''
    const raw = await this.http.request<unknown>(`/api/v1/ledger/summary${qs}`)
    return ledgerSummarySchema.parse(raw)
  }

  async listExpenses(params?: ExpenseListParams): Promise<SocietyExpense[]> {
    const search = new URLSearchParams()
    if (params?.category) search.set('category', params.category)
    const month = params?.month?.trim()
    if (month) search.set('month', month)
    const qs = search.toString()
    const raw = await this.http.request<unknown>(
      `/api/v1/ledger/expenses${qs ? `?${qs}` : ''}`,
    )
    return expenseListSchema.parse(raw).data
  }

  getExpenseReceiptPath(expenseId: string): string {
    return `/api/v1/ledger/expenses/${encodeURIComponent(expenseId)}/receipt`
  }

  async fetchReceiptUri(expenseId: string): Promise<string> {
    const remote = await authenticatedRemoteUrl(
      this.sessionStore,
      this.getExpenseReceiptPath(expenseId),
    )
    this.remoteById.set(expenseId, remote)
    return this.mediaCache.resolveAuthenticatedUri(remote)
  }

  async evictReceipt(expenseId: string): Promise<void> {
    const remote = this.remoteById.get(expenseId)
    if (!remote) return
    await this.mediaCache.evict(remote)
    this.remoteById.delete(expenseId)
  }
}
