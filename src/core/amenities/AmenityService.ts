import { wrappedListSchema } from '@/core/http/wrappedListSchema'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  amenityBookingSchema,
  amenitySchema,
  privacyWallBooking,
  type Amenity,
  type AmenityBooking,
} from '@/core/amenities/amenitySchemas'

const amenityListSchema = wrappedListSchema(amenitySchema)
const bookingListSchema = wrappedListSchema(amenityBookingSchema)

export type ListBookingsParams = {
  amenityId?: string
  date?: string
}

export type CreateBookingInput = {
  amenityId: string
  startsAt: string
  endsAt: string
  purpose?: string
}

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export class AmenityService {
  constructor(private readonly http: IHttpClient) {}

  async listAmenities(): Promise<Amenity[]> {
    const raw = await this.http.request<unknown>('/api/v1/amenities')
    return amenityListSchema.parse(raw).data
  }

  async listBookings(params: ListBookingsParams = {}): Promise<AmenityBooking[]> {
    const amenityId = omitEmpty(params.amenityId)
    const date = omitEmpty(params.date)
    const path =
      amenityId && date
        ? `/api/v1/amenities/${encodeURIComponent(amenityId)}/bookings?date=${encodeURIComponent(date)}`
        : '/api/v1/amenities/bookings/my-flat'
    const raw = await this.http.request<unknown>(path)
    return bookingListSchema.parse(raw).data.map(privacyWallBooking)
  }

  async createBooking(input: CreateBookingInput): Promise<AmenityBooking> {
    const body: Record<string, string> = {
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    }
    const purpose = omitEmpty(input.purpose)
    if (purpose) {
      body.purpose = purpose
    }
    const raw = await this.http.request<unknown>(
      `/api/v1/amenities/${encodeURIComponent(input.amenityId)}/bookings`,
      { method: 'POST', body },
    )
    return privacyWallBooking(amenityBookingSchema.parse(raw))
  }

  async cancelBooking(bookingId: string): Promise<AmenityBooking> {
    const raw = await this.http.request<unknown>(
      `/api/v1/amenities/bookings/${encodeURIComponent(bookingId)}/cancel`,
      { method: 'PATCH', body: {} },
    )
    return privacyWallBooking(amenityBookingSchema.parse(raw))
  }
}
