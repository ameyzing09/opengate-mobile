import { HandoverService } from '@/core/handover/HandoverService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const publicDoc = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Society bylaws',
  category: 'BYLAWS' as const,
  visibility: 'PUBLIC' as const,
  fileName: 'bylaws.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1200,
  notes: 'Updated 2026',
  documentDate: '2026-04-01',
  isArchived: false,
  createdAt: '2026-04-01T00:00:00.000Z',
}

const committeeDoc = {
  ...publicDoc,
  id: '22222222-2222-4222-8222-222222222222',
  title: 'Bank statement',
  category: 'BANK_STATEMENT' as const,
  visibility: 'COMMITTEE_ONLY' as const,
}

const archivedDoc = {
  ...publicDoc,
  id: '33333333-3333-4333-8333-333333333333',
  isArchived: true,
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
  resolveAuthenticatedUri: jest.fn().mockResolvedValue('file:///doc.bin'),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

function build(http: IHttpClient): HandoverService {
  return new HandoverService(http, sessionStore, mediaCache)
}

describe('HandoverService', () => {
  it('parses wrappedListSchema PUBLIC governance docs and drops others', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        data: [publicDoc, committeeDoc, archivedDoc],
        version: '0.9.0',
      }),
    }
    const rows = await build(http).listPublicDocuments('BYLAWS')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.title).toBe('Society bylaws')
    expect(http.request).toHaveBeenCalledWith(
      '/api/v1/handover/documents?visibility=PUBLIC&category=BYLAWS',
    )
  })

  it('builds authenticated file paths and propagates errors', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE')),
    }
    const service = build(http)
    await expect(service.listPublicDocuments()).rejects.toMatchObject({ code: 'OFFLINE' })
    expect(service.getDocumentFilePath(publicDoc.id)).toBe(
      `/api/v1/handover/documents/${publicDoc.id}/file`,
    )
    await expect(service.fetchDocumentUri(publicDoc.id)).resolves.toBe('file:///doc.bin')
    await service.evictDocument(publicDoc.id)
    expect(mediaCache.evict).toHaveBeenCalled()
  })

  it('rejects a bare array that skips the list envelope', async () => {
    const http: IHttpClient = { request: jest.fn().mockResolvedValue([publicDoc]) }
    await expect(build(http).listPublicDocuments()).rejects.toThrow()
  })
})
