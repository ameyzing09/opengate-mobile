import { z } from 'zod'

export const noticeCategorySchema = z.enum([
  'GENERAL',
  'MAINTENANCE',
  'EMERGENCY',
  'EVENT',
])

export const noticeSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  body: z.string(),
  category: noticeCategorySchema,
  isPinned: z.boolean(),
  createdAt: z.string(),
  hasRead: z.boolean(),
  readCount: z.number().optional(),
  totalFlats: z.number().optional(),
})

export const noticeReadSchema = z.object({
  noticeId: z.string().min(1),
  hasRead: z.literal(true),
  readAt: z.string(),
})

export type Notice = z.infer<typeof noticeSchema>
export type NoticeCategory = z.infer<typeof noticeCategorySchema>
export type NoticeReadReceipt = z.infer<typeof noticeReadSchema>
