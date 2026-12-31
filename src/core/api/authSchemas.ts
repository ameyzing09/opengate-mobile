import { z } from 'zod'
import { USER_ROLES } from '@/core/domain/roles'

export const loginResponseSchema = z.object({
  accessToken: z.string().min(1),
  expiresIn: z.number(),
  refreshToken: z.string().min(1).optional(),
})

export const meResponseSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1),
  role: z.enum(USER_ROLES),
  flatId: z.string().uuid().nullable(),
  preferredLocale: z.string().min(2),
})

export const loginRequestSchema = z.object({
  identifier: z.string().min(1),
  secret: z.string().min(1),
  deviceLabel: z.string().max(120).optional(),
})

export const logoutRequestSchema = z.object({
  refreshToken: z.string().min(1),
})