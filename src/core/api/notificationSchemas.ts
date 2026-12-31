import { z } from 'zod'

export const registerDeviceRequestSchema = z.object({
  platform: z.enum(['ANDROID', 'IOS']),
  pushToken: z.string().min(1).max(512),
  deviceLabel: z.string().max(120).optional(),
})

export const revokeDeviceRequestSchema = z.object({
  pushToken: z.string().min(1).max(512),
})