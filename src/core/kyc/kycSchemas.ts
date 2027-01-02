import { z } from 'zod'

export const KYC_MAX_BYTES = 5 * 1024 * 1024

export const KYC_ALLOWED_MIME = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

export const kycVerificationStatusSchema = z.enum(['PENDING', 'VERIFIED', 'REJECTED'])

export const kycDocTypeSchema = z.enum([
  'RENT_AGREEMENT',
  'POLICE_VERIFICATION',
  'OWNER_ID_PROOF',
  'TENANT_ID_PROOF',
  'OTHER',
])

export const kycMimeSchema = z.enum(KYC_ALLOWED_MIME)

export const tenantLeaseSchema = z.object({
  id: z.string().min(1),
  flatId: z.string().min(1),
  wing: z.string(),
  flatNumber: z.string(),
  tenantFullName: z.string(),
  tenantPhone: z.string(),
  tenantEmail: z.string().nullable(),
  leaseStartDate: z.string(),
  leaseEndDate: z.string(),
  verificationStatus: kycVerificationStatusSchema,
  rejectionReason: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const kycDocumentSchema = z.object({
  id: z.string().min(1),
  flatId: z.string().min(1),
  tenantLeaseId: z.string().nullable(),
  docType: kycDocTypeSchema,
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  verificationStatus: kycVerificationStatusSchema,
  reviewNote: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
})

export type KycVerificationStatus = z.infer<typeof kycVerificationStatusSchema>
export type KycDocType = z.infer<typeof kycDocTypeSchema>
export type KycMime = z.infer<typeof kycMimeSchema>
export type TenantLease = z.infer<typeof tenantLeaseSchema>
export type KycDocument = z.infer<typeof kycDocumentSchema>

export type CreateLeaseInput = {
  tenantFullName: string
  tenantPhone: string
  tenantEmail?: string
  leaseStartDate: string
  leaseEndDate: string
}

export type UploadKycDocumentInput = {
  uri: string
  fileName: string
  mimeType: string
  sizeBytes: number
  docType: KycDocType
  tenantLeaseId?: string
}
