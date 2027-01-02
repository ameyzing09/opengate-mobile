import { HelpdeskService } from '@/core/helpdesk/HelpdeskService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { seedUploadFile } from '@/core/http/seedUploadFile.fixture'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'

const ticket = {
  id: '33333333-3333-4333-8333-333333333333',
  ticketNumber: 'HD-001',
  flatId: '44444444-4444-4444-8444-444444444444',
  wing: 'B',
  flatNumber: '304',
  category: 'PLUMBING' as const,
  priority: 'MEDIUM' as const,
  status: 'OPEN' as const,
  title: 'Leak',
  description: 'Kitchen',
  hasIssuePhoto: true,
  hasResolutionPhoto: false,
  assignedToName: null,
  resolutionNote: null,
  resolvedAt: null,
  rating: null,
  ratingComment: null,
  ratedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const compression: IPhotoCompressionService = {
  compressImageForUpload: jest.fn(),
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
  resolveAuthenticatedUri: jest.fn().mockResolvedValue('file:///cached.jpg'),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

function build(http: IHttpClient): HelpdeskService {
  return new HelpdeskService(http, compression, sessionStore, mediaCache)
}

describe('HelpdeskService', () => {
  beforeEach(async () => {
    const uri = await seedUploadFile('compressed.jpg')
    ;(compression.compressImageForUpload as jest.Mock).mockResolvedValue({
      uri,
      name: 'helpdesk.jpg',
      type: 'image/jpeg',
    })
  })

  it('parses tickets from the wrappedListSchema envelope', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({ data: [ticket], version: '0.5.0' }),
    }
    const rows = await build(http).listTickets()
    expect(rows).toHaveLength(1)
    expect(rows[0]?.ticketNumber).toBe('HD-001')
    expect(http.request).toHaveBeenCalledWith('/api/v1/helpdesk/tickets')
  })

  it('uploads a compressed photo then creates the ticket', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ photoToken: 'helpdesk-photos/abc.jpg' })
        .mockResolvedValueOnce(ticket),
    }
    const service = build(http)
    const token = await service.uploadPhoto('file:///raw.jpg')
    const created = await service.createTicket({
      category: 'PLUMBING',
      priority: 'MEDIUM',
      title: 'Leak',
      description: 'Kitchen',
      issuePhotoKey: token,
    })
    expect(token).toBe('helpdesk-photos/abc.jpg')
    expect(created.id).toBe(ticket.id)
    expect(http.request).toHaveBeenNthCalledWith(
      1,
      '/api/v1/helpdesk/photos',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(http.request).toHaveBeenNthCalledWith(
      2,
      '/api/v1/helpdesk/tickets',
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({ issuePhotoKey: 'helpdesk-photos/abc.jpg' }),
      }),
    )
  })

  it('rates and cancels tickets and propagates errors', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ ...ticket, status: 'RESOLVED', rating: 5 })
        .mockResolvedValueOnce({ ...ticket, status: 'CANCELLED' })
        .mockRejectedValueOnce(new ApiRequestError('Ticket has already been rated', 409)),
    }
    const service = build(http)
    const rated = await service.rateTicket(ticket.id, 5, 'Thanks')
    expect(rated.rating).toBe(5)
    const cancelled = await service.cancelTicket(ticket.id)
    expect(cancelled.status).toBe('CANCELLED')
    await expect(service.rateTicket(ticket.id, 4)).rejects.toMatchObject({ status: 409 })
  })

  it('builds authenticated photo paths without presigned URLs', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const service = build(http)
    expect(service.getPhotoUrl(ticket.id, 'issue')).toBe(
      `/api/v1/helpdesk/tickets/${ticket.id}/photos/issue`,
    )
    const uri = await service.fetchPhotoUri(ticket.id, 'resolution')
    expect(uri).toBe('file:///cached.jpg')
    expect(mediaCache.resolveAuthenticatedUri).toHaveBeenCalledWith(
      `https://api.example.com/api/v1/helpdesk/tickets/${ticket.id}/photos/resolution`,
    )
  })
})
