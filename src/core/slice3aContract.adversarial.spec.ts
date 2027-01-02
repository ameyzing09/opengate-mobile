import { NoticesService } from '@/core/notices/NoticesService'
import { PollsService } from '@/core/polls/PollsService'
import { HelpdeskService } from '@/core/helpdesk/HelpdeskService'
import { AmenityService } from '@/core/amenities/AmenityService'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'

const notice = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Water shutdown',
  body: 'Tomorrow 10-2',
  category: 'MAINTENANCE' as const,
  isPinned: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  hasRead: false,
}

const poll = {
  id: '22222222-2222-4222-8222-222222222222',
  question: 'Pool open?',
  closesAt: '2026-12-31T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  isClosed: false,
  totalVotes: 0,
  myFlatVotedOptionId: null,
  options: [{ id: 'opt-yes', label: 'Yes', sortOrder: 0, voteCount: 0 }],
}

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
  hasIssuePhoto: false,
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

const amenity = {
  id: '55555555-5555-4555-8555-555555555555',
  name: 'Clubhouse Hall',
  description: null,
  location: null,
  openMinute: 360,
  closeMinute: 1320,
  slotDurationMinutes: 60,
  maxBookingHours: 4,
  maxAdvanceDays: 30,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const compression: IPhotoCompressionService = {
  compressImageForUpload: jest.fn(),
}
const sessionStore = {
  loadSocietyConfig: jest.fn(),
} as unknown as IAuthSessionStore
const mediaCache: IAuthenticatedMediaCache = {
  resolveAuthenticatedUri: jest.fn(),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

function helpdesk(http: IHttpClient): HelpdeskService {
  return new HelpdeskService(http, compression, sessionStore, mediaCache)
}

describe('Slice 3A contract envelopes and payloads', () => {
  it('rejects malformed notice and poll list envelopes', async () => {
    const notices = new NoticesService({
      request: jest.fn().mockResolvedValue({ items: 'nope' }),
    })
    const polls = new PollsService({
      request: jest.fn().mockResolvedValue([poll]),
    })
    await expect(notices.list()).rejects.toThrow()
    await expect(polls.list()).rejects.toThrow()
    const okNotices = new NoticesService({
      request: jest.fn().mockResolvedValue({ items: [notice], page: 1, limit: 50, total: 1 }),
    })
    await expect(okNotices.list()).resolves.toHaveLength(1)
  })

  it('rejects malformed helpdesk and amenity envelopes that are not { data }', async () => {
    const tickets = helpdesk({ request: jest.fn().mockResolvedValue({ items: [ticket] }) })
    const amenities = new AmenityService({
      request: jest.fn().mockResolvedValue([amenity]),
    })
    await expect(tickets.listTickets()).rejects.toThrow()
    await expect(amenities.listAmenities()).rejects.toThrow()
    const wrapped = helpdesk({
      request: jest.fn().mockResolvedValue({ data: [ticket], version: '0.5.0' }),
    })
    await expect(wrapped.listTickets()).resolves.toHaveLength(1)
  })

  it('omits empty optional strings on POST and PATCH bodies', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce(ticket)
        .mockResolvedValueOnce({ ...ticket, status: 'RESOLVED', rating: 5 })
        .mockResolvedValueOnce({
          id: 'b1',
          amenityId: amenity.id,
          startsAt: '2027-01-15T04:30:00.000Z',
          endsAt: '2027-01-15T05:30:00.000Z',
          status: 'CONFIRMED',
          isOwnFlat: true,
        }),
    }
    const desk = helpdesk(http)
    await desk.createTicket({
      category: 'PLUMBING',
      priority: 'MEDIUM',
      title: 'Leak',
      description: 'Kitchen',
      issuePhotoKey: '   ',
    })
    await desk.rateTicket(ticket.id, 5, '  ')
    await new AmenityService(http).createBooking({
      amenityId: amenity.id,
      startsAt: '2027-01-15T04:30:00.000Z',
      endsAt: '2027-01-15T05:30:00.000Z',
      purpose: '',
    })
    expect(http.request).toHaveBeenNthCalledWith(
      1,
      '/api/v1/helpdesk/tickets',
      expect.objectContaining({
        body: {
          category: 'PLUMBING',
          priority: 'MEDIUM',
          title: 'Leak',
          description: 'Kitchen',
        },
      }),
    )
    expect(http.request).toHaveBeenNthCalledWith(
      2,
      `/api/v1/helpdesk/tickets/${ticket.id}/rating`,
      expect.objectContaining({ body: { rating: 5 } }),
    )
    expect(http.request).toHaveBeenNthCalledWith(
      3,
      `/api/v1/amenities/${amenity.id}/bookings`,
      expect.objectContaining({
        body: {
          startsAt: '2027-01-15T04:30:00.000Z',
          endsAt: '2027-01-15T05:30:00.000Z',
        },
      }),
    )
  })

  it('rejects out-of-range helpdesk ratings before POST', async () => {
    const http: IHttpClient = { request: jest.fn() }
    const desk = helpdesk(http)
    await expect(desk.rateTicket(ticket.id, 0)).rejects.toThrow()
    await expect(desk.rateTicket(ticket.id, 6)).rejects.toThrow()
    await expect(desk.rateTicket(ticket.id, 2.5)).rejects.toThrow()
    expect(http.request).not.toHaveBeenCalled()
  })
})
