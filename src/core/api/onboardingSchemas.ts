import { z } from 'zod'
import { loginResponseSchema } from '@/core/api/authSchemas'
import { wrappedListSchema } from '@/core/http/wrappedListSchema'

export const societyInfoSchema = z.object({
  isBootstrapped: z.boolean(),
  societyName: z.string().min(1).optional(),
  societyCode: z.string().min(1).optional(),
  defaultLocale: z.string().min(2),
  minMobileVersion: z.string().min(1),
  selfRegistrationEnabled: z.boolean(),
})

export const flatStructureWingSchema = z.object({
  wing: z.string().min(1),
  flatNumbers: z.array(z.string().min(1)),
})

export const flatsStructureResponseSchema = wrappedListSchema(flatStructureWingSchema)

export const activationModeSchema = z.enum(['FLAT_INVITE', 'FAMILY_JOIN'])

export const activateAccountRequestSchema = z
  .object({
    mode: activationModeSchema,
    wing: z.string().min(1).max(32),
    flatNumber: z.string().min(1).max(32),
    code: z.string().min(8).max(16),
    displayName: z.string().min(1).max(120),
    phone: z.string().max(20).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).max(72),
    deviceLabel: z.string().max(120).optional(),
  })
  .refine((row) => Boolean(row.phone?.trim()) || Boolean(row.email?.trim()), {
    message: 'Phone or email is required',
    path: ['phone'],
  })

export const registrationResidentTypeSchema = z.enum(['OWNER', 'TENANT', 'FAMILY_MEMBER'])

export const registerRequestSchema = z
  .object({
    wing: z.string().min(1).max(32),
    flatNumber: z.string().min(1).max(32),
    displayName: z.string().min(1).max(120),
    phone: z.string().max(20).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).max(72),
    residentType: registrationResidentTypeSchema,
  })
  .refine((row) => Boolean(row.phone?.trim()) || Boolean(row.email?.trim()), {
    message: 'Phone or email is required',
    path: ['phone'],
  })

export const registerResponseSchema = z.object({
  requestId: z.string().uuid(),
  status: z.literal('PENDING'),
})

export const guardRedeemRequestSchema = z.object({
  token: z.string().min(8),
})

export const guardRedeemResponseSchema = z.object({
  societyName: z.string().min(1),
  guardDisplayName: z.string().min(1),
  loginIdentifierHint: z.string().min(1),
})

export const activateResponseSchema = loginResponseSchema

export type SocietyInfo = z.infer<typeof societyInfoSchema>
export type FlatStructureWing = z.infer<typeof flatStructureWingSchema>
export type ActivateAccountRequest = z.infer<typeof activateAccountRequestSchema>
export type RegisterRequestPayload = z.infer<typeof registerRequestSchema>
export type GuardRedeemResponse = z.infer<typeof guardRedeemResponseSchema>