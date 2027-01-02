import { z } from 'zod'

export const helpdeskCategorySchema = z.enum([
  'PLUMBING',
  'ELECTRICAL',
  'LIFT',
  'HOUSEKEEPING',
  'SECURITY',
  'OTHER',
])

export const helpdeskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH'])

export const helpdeskStatusSchema = z.enum([
  'OPEN',
  'IN_PROGRESS',
  'ESCALATED',
  'RESOLVED',
  'CLOSED',
  'CANCELLED',
])

export const helpdeskPhotoKindSchema = z.enum(['issue', 'resolution'])

export const helpdeskTicketSchema = z.object({
  id: z.string().min(1),
  ticketNumber: z.string(),
  flatId: z.string().min(1),
  wing: z.string(),
  flatNumber: z.string(),
  category: helpdeskCategorySchema,
  priority: helpdeskPrioritySchema,
  status: helpdeskStatusSchema,
  title: z.string(),
  description: z.string(),
  hasIssuePhoto: z.boolean(),
  hasResolutionPhoto: z.boolean(),
  assignedToName: z.string().nullable(),
  resolutionNote: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  rating: z.number().nullable(),
  ratingComment: z.string().nullable(),
  ratedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const helpdeskPhotoUploadSchema = z.object({
  photoToken: z.string().min(1),
})

export type HelpdeskTicket = z.infer<typeof helpdeskTicketSchema>
export type HelpdeskCategory = z.infer<typeof helpdeskCategorySchema>
export type HelpdeskPriority = z.infer<typeof helpdeskPrioritySchema>
export type HelpdeskStatus = z.infer<typeof helpdeskStatusSchema>
export type HelpdeskPhotoKind = z.infer<typeof helpdeskPhotoKindSchema>
