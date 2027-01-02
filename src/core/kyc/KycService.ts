import { wrappedListSchema } from '@/core/http/wrappedListSchema'
import { authenticatedRemoteUrl } from '@/core/http/authenticatedRemoteUrl'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import { isIsoDate } from '@/core/http/isoDate'
import { appendKycUpload, assertKycUploadAllowed } from '@/core/kyc/kycUpload'
import {
  kycDocumentSchema,
  tenantLeaseSchema,
  type CreateLeaseInput,
  type KycDocument,
  type TenantLease,
  type UploadKycDocumentInput,
} from '@/core/kyc/kycSchemas'

const leaseListSchema = wrappedListSchema(tenantLeaseSchema)
const documentListSchema = wrappedListSchema(kycDocumentSchema)

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function leaseBody(input: CreateLeaseInput): Record<string, string> {
  const tenantFullName = omitEmpty(input.tenantFullName)
  const tenantPhone = omitEmpty(input.tenantPhone)
  const leaseStartDate = omitEmpty(input.leaseStartDate)
  const leaseEndDate = omitEmpty(input.leaseEndDate)
  if (!tenantFullName || !tenantPhone || !leaseStartDate || !leaseEndDate) {
    throw new Error('Tenant name, phone, and lease dates are required')
  }
  if (!isIsoDate(leaseStartDate) || !isIsoDate(leaseEndDate)) {
    throw new Error('Lease dates must use YYYY-MM-DD')
  }
  if (!(leaseEndDate > leaseStartDate)) {
    throw new Error('leaseEndDate must be after leaseStartDate')
  }
  const body: Record<string, string> = {
    tenantFullName,
    tenantPhone,
    leaseStartDate,
    leaseEndDate,
  }
  const tenantEmail = omitEmpty(input.tenantEmail)
  if (tenantEmail) body.tenantEmail = tenantEmail
  return body
}

export class KycService {
  private readonly remoteById = new Map<string, string>()

  constructor(
    private readonly http: IHttpClient,
    private readonly sessionStore: IAuthSessionStore,
    private readonly mediaCache: IAuthenticatedMediaCache,
  ) {}

  async listLeases(): Promise<TenantLease[]> {
    const raw = await this.http.request<unknown>('/api/v1/kyc/leases')
    return leaseListSchema.parse(raw).data
  }

  async createLease(input: CreateLeaseInput): Promise<TenantLease> {
    const raw = await this.http.request<unknown>('/api/v1/kyc/leases', {
      method: 'POST',
      body: leaseBody(input),
    })
    return tenantLeaseSchema.parse(raw)
  }

  async listDocuments(): Promise<KycDocument[]> {
    const raw = await this.http.request<unknown>('/api/v1/kyc/documents')
    return documentListSchema.parse(raw).data
  }

  async uploadDocument(input: UploadKycDocumentInput): Promise<KycDocument> {
    assertKycUploadAllowed(input)
    const form = new FormData()
    appendKycUpload(form, input)
    const raw = await this.http.request<unknown>('/api/v1/kyc/documents', {
      method: 'POST',
      bodyForm: form,
    })
    return kycDocumentSchema.parse(raw)
  }

  getDocumentFilePath(documentId: string): string {
    return `/api/v1/kyc/documents/${encodeURIComponent(documentId)}/file`
  }

  async fetchDocumentUri(documentId: string): Promise<string> {
    const remote = await authenticatedRemoteUrl(
      this.sessionStore,
      this.getDocumentFilePath(documentId),
    )
    this.remoteById.set(documentId, remote)
    return this.mediaCache.resolveAuthenticatedUri(remote)
  }

  async evictDocument(documentId: string): Promise<void> {
    const remote = this.remoteById.get(documentId)
    if (!remote) return
    await this.mediaCache.evict(remote)
    this.remoteById.delete(documentId)
  }
}
