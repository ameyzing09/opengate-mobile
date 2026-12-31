import { z } from 'zod'
import { wrappedListSchema } from '@/core/http/wrappedListSchema'

export const gateEntryTypeSchema = z.enum([
  'VISITOR',
  'DELIVERY',
  'DAILY_HELP',
  'CHILD_EXIT',
])

export const gateEntryStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'DENIED',
  'LEAVE_AT_GATE',
  'EXPIRED',
  'QUEUED_OFFLINE',
])

export const deliveryPartnerSchema = z.enum([
  'SWIGGY',
  'AMAZON',
  'BLINKIT',
  'ZOMATO',
  'OTHER',
])

export const gateEntrySchema = z.object({
  id: z.string(),
  clientIdempotencyKey: z.string(),
  flatId: z.string(),
  wing: z.string().optional(),
  flatNumber: z.string().optional(),
  entryType: gateEntryTypeSchema,
  status: gateEntryStatusSchema,
  visitorName: z.string().optional(),
  deliveryPartner: deliveryPartnerSchema.optional(),
  vehicleNumber: z.string().optional(),
  note: z.string().optional(),
  hasPhoto: z.boolean().default(false),
  isHighPriority: z.boolean(),
  isOfflineCaptured: z.boolean(),
  clientCapturedAt: z.string(),
  decidedAt: z.string().optional(),
  createdAt: z.string(),
})

export const flatDirectoryItemSchema = z.object({
  flatId: z.string(),
  wing: z.string(),
  flatNumber: z.string(),
  occupancyStatus: z.enum(['OCCUPIED', 'VACANT']),
})

export const flatsDirectoryResponseSchema = z.object({
  items: z.array(flatDirectoryItemSchema),
  updatedAt: z.string(),
})

export const photoUploadResponseSchema = z.object({
  photoObjectKey: z.string().min(1),
})

export const syncBatchResultSchema = z.object({
  synced: z.array(gateEntrySchema),
  alreadyExisted: z.array(gateEntrySchema),
  failed: z.array(
    z.object({
      clientIdempotencyKey: z.string(),
      reason: z.string(),
    }),
  ),
})

export const gateEntryListEnvelopeSchema = wrappedListSchema(gateEntrySchema)

export type GateEntry = z.infer<typeof gateEntrySchema>
export type FlatDirectoryItem = z.infer<typeof flatDirectoryItemSchema>
export type SyncBatchResult = z.infer<typeof syncBatchResultSchema>

export function parseGateEntryList(raw: unknown): GateEntry[] {
  const wrapped = gateEntryListEnvelopeSchema.safeParse(raw)
  if (wrapped.success) {
    return wrapped.data.data
  }
  return z.array(gateEntrySchema).parse(raw)
}