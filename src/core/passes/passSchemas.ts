import { z } from 'zod'

export const guestPassStatusSchema = z.enum([
  'UPCOMING',
  'ACTIVE',
  'USED',
  'REVOKED',
  'EXPIRED',
])

export const guestPassSchema = z.object({
  id: z.string().uuid(),
  guestName: z.string().min(1),
  status: guestPassStatusSchema,
  validFrom: z.string(),
  validUntil: z.string(),
  createdAt: z.string(),
  usedAt: z.string().optional(),
  revokedAt: z.string().optional(),
  otpCode: z.string().optional(),
  qrPayload: z.string().optional(),
})

export const verifyGuestPassRequestSchema = z.object({
  flatId: z.string().uuid(),
  otpCode: z.string().regex(/^\d{6}$/),
})

export type GuestPass = z.infer<typeof guestPassSchema>
export type GuestPassStatus = z.infer<typeof guestPassStatusSchema>

export type ParsedGuestPassQr =
  | { ok: true; flatId: string; otpCode: string }
  | { ok: false }

const PASS_PREFIX = 'OPENGATE:PASS:'

export function parseGuestPassQr(raw: string): ParsedGuestPassQr {
  const trimmed = raw.trim()
  if (!trimmed.startsWith(PASS_PREFIX)) {
    return { ok: false }
  }
  const rest = trimmed.slice(PASS_PREFIX.length)
  const lastColon = rest.lastIndexOf(':')
  if (lastColon <= 0 || lastColon === rest.length - 1) {
    return { ok: false }
  }
  const flatId = rest.slice(0, lastColon)
  const otpCode = rest.slice(lastColon + 1)
  const uuid = z.string().uuid().safeParse(flatId)
  if (!uuid.success || !/^\d{6}$/.test(otpCode)) {
    return { ok: false }
  }
  return { ok: true, flatId: uuid.data, otpCode }
}