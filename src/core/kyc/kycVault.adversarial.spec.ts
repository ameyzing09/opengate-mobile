import { KycService } from '@/core/kyc/KycService'
import { KYC_MAX_BYTES } from '@/core/kyc/kycSchemas'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const sessionStore = {
  loadSocietyConfig: jest.fn().mockResolvedValue({
    baseUrl: 'https://api.example.com',
    societyCode: 'D',
    societyName: 'D',
    defaultLocale: 'en',
    selfRegistrationEnabled: true,
  }),
  getAccessToken: () => 'token',
} as unknown as IAuthSessionStore

const mediaCache: IAuthenticatedMediaCache = {
  resolveAuthenticatedUri: jest.fn().mockResolvedValue('file:///cached.bin'),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

function build(http: IHttpClient): KycService {
  return new KycService(http, sessionStore, mediaCache)
}

describe('KYC vault adversarial boundaries', () => {
  it('rejects oversized and unsupported MIME uploads before any network call', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const service = build(http)
    await expect(
      service.uploadDocument({
        uri: 'file:///huge.pdf',
        fileName: 'huge.pdf',
        mimeType: 'application/pdf',
        sizeBytes: KYC_MAX_BYTES + 1,
        docType: 'OTHER',
      }),
    ).rejects.toMatchObject({ status: 413, code: 'FILE_TOO_LARGE' })
    await expect(
      service.uploadDocument({
        uri: 'file:///page.html',
        fileName: 'page.html',
        mimeType: 'text/html',
        sizeBytes: 12,
        docType: 'OTHER',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'UNSUPPORTED_MEDIA' })
    await expect(
      service.uploadDocument({
        uri: 'file:///icon.svg',
        fileName: 'icon.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 12,
        docType: 'OTHER',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'UNSUPPORTED_MEDIA' })
    expect(http.request).not.toHaveBeenCalled()
  })

  it('rejects leaseEndDate <= leaseStartDate without calling the API', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const service = build(http)
    const base = { tenantFullName: 'Tenant', tenantPhone: '9000000000' }
    await expect(
      service.createLease({ ...base, leaseStartDate: '2026-12-31', leaseEndDate: '2026-01-01' }),
    ).rejects.toThrow('leaseEndDate must be after leaseStartDate')
    await expect(
      service.createLease({ ...base, leaseStartDate: '2026-06-01', leaseEndDate: '2026-06-01' }),
    ).rejects.toThrow('leaseEndDate must be after leaseStartDate')
    expect(http.request).not.toHaveBeenCalled()
  })

  it('omits empty tenantEmail and downloads through the authenticated media cache', async () => {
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
    const http: IHttpClient = { request: jest.fn().mockResolvedValue(lease) }
    const service = build(http)
    await service.createLease({
      tenantFullName: 'Tenant',
      tenantPhone: '9000000000',
      tenantEmail: '  ',
      leaseStartDate: '2026-01-01',
      leaseEndDate: '2026-12-31',
    })
    expect(http.request).toHaveBeenCalledWith('/api/v1/kyc/leases', {
      method: 'POST',
      body: {
        tenantFullName: 'Tenant',
        tenantPhone: '9000000000',
        leaseStartDate: '2026-01-01',
        leaseEndDate: '2026-12-31',
      },
    })
    await expect(service.fetchDocumentUri(lease.id)).resolves.toBe('file:///cached.bin')
    expect(mediaCache.resolveAuthenticatedUri).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/kyc/documents/11111111-1111-4111-8111-111111111111/file',
    )
    expect(service.getDocumentFilePath(lease.id)).not.toMatch(/presign|storageKey/i)
  })
})
