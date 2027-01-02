import { KycService } from '@/core/kyc/KycService'
import { KYC_MAX_BYTES } from '@/core/kyc/kycSchemas'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { seedUploadFile } from '@/core/http/seedUploadFile.fixture'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const lease = {
  id: '11111111-1111-4111-8111-111111111111',
  flatId: '22222222-2222-4222-8222-222222222222',
  wing: 'B',
  flatNumber: '304',
  tenantFullName: 'Tenant',
  tenantPhone: '9000000000',
  tenantEmail: null,
  leaseStartDate: '2026-01-01',
  leaseEndDate: '2026-12-31',
  verificationStatus: 'PENDING' as const,
  rejectionReason: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const document = {
  id: '33333333-3333-4333-8333-333333333333',
  flatId: lease.flatId,
  tenantLeaseId: null,
  docType: 'RENT_AGREEMENT' as const,
  fileName: 'rent.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 8,
  verificationStatus: 'PENDING' as const,
  reviewNote: null,
  reviewedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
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
  resolveAuthenticatedUri: jest.fn().mockResolvedValue('file:///cached.bin'),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

function build(http: IHttpClient): KycService {
  return new KycService(http, sessionStore, mediaCache)
}

describe('KycService', () => {
  it('parses leases and documents from wrappedListSchema envelopes', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ data: [lease], version: '0.9.0' })
        .mockResolvedValueOnce({ data: [document], version: '0.9.0' }),
    }
    const service = build(http)
    expect((await service.listLeases())[0]?.tenantFullName).toBe('Tenant')
    expect((await service.listDocuments())[0]?.fileName).toBe('rent.pdf')
  })

  it('rejects files larger than 5 MB before any network call', async () => {
    const http: IHttpClient = { request: jest.fn() }
    await expect(
      build(http).uploadDocument({
        uri: 'file:///huge.pdf',
        fileName: 'huge.pdf',
        mimeType: 'application/pdf',
        sizeBytes: KYC_MAX_BYTES + 1,
        docType: 'OTHER',
      }),
    ).rejects.toMatchObject({ status: 413, code: 'FILE_TOO_LARGE' })
    expect(http.request).not.toHaveBeenCalled()
  })

  it('uploads multipart KYC and propagates 400/413 errors', async () => {
    const uri = await seedUploadFile('kyc.pdf')
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce(document)
        .mockRejectedValueOnce(new ApiRequestError('bad type', 400, 'UNSUPPORTED_MEDIA'))
        .mockRejectedValueOnce(new ApiRequestError('too large', 413, 'FILE_TOO_LARGE')),
    }
    const service = build(http)
    const uploaded = await service.uploadDocument({
      uri,
      fileName: 'kyc.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 8,
      docType: 'RENT_AGREEMENT',
    })
    expect(uploaded.id).toBe(document.id)
    expect(http.request).toHaveBeenCalledWith(
      '/api/v1/kyc/documents',
      expect.objectContaining({ method: 'POST' }),
    )
    await expect(
      service.uploadDocument({
        uri,
        fileName: 'kyc.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 8,
        docType: 'RENT_AGREEMENT',
      }),
    ).rejects.toMatchObject({ status: 400 })
    await expect(
      service.uploadDocument({
        uri,
        fileName: 'kyc.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 8,
        docType: 'RENT_AGREEMENT',
      }),
    ).rejects.toMatchObject({ status: 413 })
  })

  it('rejects inverted lease dates and builds authenticated file paths', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const service = build(http)
    await expect(
      service.createLease({
        tenantFullName: 'Tenant',
        tenantPhone: '9000000000',
        leaseStartDate: '2026-12-31',
        leaseEndDate: '2026-01-01',
      }),
    ).rejects.toThrow('leaseEndDate must be after leaseStartDate')
    expect(service.getDocumentFilePath(document.id)).toBe(
      `/api/v1/kyc/documents/${document.id}/file`,
    )
    await expect(service.fetchDocumentUri(document.id)).resolves.toBe('file:///cached.bin')
    await service.evictDocument(document.id)
    expect(mediaCache.evict).toHaveBeenCalled()
  })

  it('rejects non-ISO lease dates before any network call', async () => {
    const http: IHttpClient = { request: jest.fn() }
    await expect(
      build(http).createLease({
        tenantFullName: 'Tenant',
        tenantPhone: '9000000000',
        leaseStartDate: '01-01-2026',
        leaseEndDate: '31-12-2026',
      }),
    ).rejects.toThrow('Lease dates must use YYYY-MM-DD')
    expect(http.request).not.toHaveBeenCalled()
  })
})
