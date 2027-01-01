import { AmenityService } from '@/core/amenities/AmenityService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const clubhouse = {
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

const ownBooking = {
  id: '66666666-6666-4666-8666-666666666666',
  amenityId: clubhouse.id,
  startsAt: '2027-01-15T04:30:00.000Z',
  endsAt: '2027-01-15T05:30:00.000Z',
  status: 'CONFIRMED' as const,
  isOwnFlat: true,
  wing: 'B',
  flatNumber: '304',
}

const foreignBooking = {
  id: '77777777-7777-4777-8777-777777777777',
  amenityId: clubhouse.id,
  startsAt: '2027-01-15T05:30:00.000Z',
  endsAt: '2027-01-15T06:30:00.000Z',
  status: 'CONFIRMED' as const,
  isOwnFlat: false,
  wing: 'C',
  flatNumber: '101',
  purpose: 'Birthday',
}

describe('AmenityService', () => {
  it('parses amenities and bookings from wrappedListSchema envelopes', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ data: [clubhouse], version: '0.5.0' })
        .mockResolvedValueOnce({ data: [ownBooking, foreignBooking] }),
    }
    const service = new AmenityService(http)
    const amenities = await service.listAmenities()
    expect(amenities[0]?.name).toBe('Clubhouse Hall')
    const bookings = await service.listBookings({
      amenityId: clubhouse.id,
      date: '2027-01-15',
    })
    expect(bookings).toHaveLength(2)
    expect(bookings[1]?.isOwnFlat).toBe(false)
    expect(bookings[1]).not.toHaveProperty('flatNumber')
    expect(bookings[1]).not.toHaveProperty('wing')
    expect(http.request).toHaveBeenCalledWith(
      `/api/v1/amenities/${clubhouse.id}/bookings?date=2027-01-15`,
    )
  })

  it('propagates 409 BOOKING_SLOT_CONFLICT and cancels a booking', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockRejectedValueOnce(
          new ApiRequestError(
            'Selected time slot overlaps with an existing booking',
            409,
            'BOOKING_SLOT_CONFLICT',
          ),
        )
        .mockResolvedValueOnce({ ...ownBooking, status: 'CANCELLED' }),
    }
    const service = new AmenityService(http)
    await expect(
      service.createBooking({
        amenityId: clubhouse.id,
        startsAt: ownBooking.startsAt,
        endsAt: ownBooking.endsAt,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'BOOKING_SLOT_CONFLICT' })
    const cancelled = await service.cancelBooking(ownBooking.id)
    expect(cancelled.status).toBe('CANCELLED')
    expect(http.request).toHaveBeenCalledWith(
      `/api/v1/amenities/bookings/${ownBooking.id}/cancel`,
      { method: 'PATCH', body: {} },
    )
  })
})
