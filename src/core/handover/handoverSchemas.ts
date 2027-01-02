import { z } from 'zod'

export const governanceDocCategorySchema = z.enum([
  'REGISTRATION_CERT',
  'BYLAWS',
  'BLUEPRINT',
  'AGM_MINUTES',
  'SGM_MINUTES',
  'AMC_CONTRACT',
  'BANK_STATEMENT',
  'OTHER',
])

export const governanceDocVisibilitySchema = z.enum(['PUBLIC', 'COMMITTEE_ONLY'])

export const governanceDocumentSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  category: governanceDocCategorySchema,
  visibility: governanceDocVisibilitySchema,
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  notes: z.string().nullable(),
  documentDate: z.string().nullable(),
  isArchived: z.boolean(),
  createdAt: z.string(),
})

export type GovernanceDocCategory = z.infer<typeof governanceDocCategorySchema>
export type GovernanceDocVisibility = z.infer<typeof governanceDocVisibilitySchema>
export type GovernanceDocument = z.infer<typeof governanceDocumentSchema>
