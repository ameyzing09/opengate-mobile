import type { Amenity, AmenityBooking } from '@/core/amenities/amenitySchemas'

const DATE_STRIP_DAYS = 7
const MS_PER_MINUTE = 60_000

export type SlotRow = {
  startsAt: string
  endsAt: string
  booking?: AmenityBooking
}

export function istDayStart(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000+05:30`)
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(base: Date, delta: number): Date {
  const next = new Date(base)
  next.setDate(next.getDate() + delta)
  return next
}

export function dateStripKeys(anchor: Date, maxAdvanceDays: number): string[] {
  const span = Math.min(DATE_STRIP_DAYS, Math.max(1, Math.floor(maxAdvanceDays) + 1))
  return Array.from({ length: span }, (_, index) => formatDateKey(addDays(anchor, index)))
}

export function buildSlotsForDay(
  amenity: Amenity,
  dateKey: string,
  bookings: AmenityBooking[],
): SlotRow[] {
  const dayStart = istDayStart(dateKey)
  const slots: SlotRow[] = []
  let minute = amenity.openMinute
  while (minute + amenity.slotDurationMinutes <= amenity.closeMinute) {
    const start = new Date(dayStart.getTime() + minute * MS_PER_MINUTE)
    const end = new Date(
      dayStart.getTime() + (minute + amenity.slotDurationMinutes) * MS_PER_MINUTE,
    )
    const startsAt = start.toISOString()
    const endsAt = end.toISOString()
    const booking = bookings.find(
      (row) =>
        row.status === 'CONFIRMED' && row.startsAt < endsAt && row.endsAt > startsAt,
    )
    slots.push({ startsAt, endsAt, booking })
    minute += amenity.slotDurationMinutes
  }
  return slots
}

export function formatSlotTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function bookingHours(startsAt: string, endsAt: string): number {
  return (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 3_600_000
}
