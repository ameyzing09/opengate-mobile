import { z } from 'zod'

export const amenityBookingStatusSchema = z.enum(['CONFIRMED', 'CANCELLED'])

export const amenitySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string().nullable(),
  location: z.string().nullable(),
  openMinute: z.number(),
  closeMinute: z.number(),
  slotDurationMinutes: z.number(),
  maxBookingHours: z.number(),
  maxAdvanceDays: z.number(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const amenityBookingSchema = z.object({
  id: z.string().min(1),
  amenityId: z.string().min(1),
  startsAt: z.string(),
  endsAt: z.string(),
  status: amenityBookingStatusSchema,
  isOwnFlat: z.boolean(),
  wing: z.string().optional(),
  flatNumber: z.string().optional(),
  purpose: z.string().nullable().optional(),
})

export type Amenity = z.infer<typeof amenitySchema>
export type AmenityBooking = z.infer<typeof amenityBookingSchema>
export type AmenityBookingStatus = z.infer<typeof amenityBookingStatusSchema>

export function privacyWallBooking(row: AmenityBooking): AmenityBooking {
  if (row.isOwnFlat) {
    return row
  }
  return {
    id: row.id,
    amenityId: row.amenityId,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    status: row.status,
    isOwnFlat: false,
  }
}
