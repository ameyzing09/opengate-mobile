import { z } from 'zod'

export const occupancyStatusSchema = z.enum(['OCCUPIED', 'VACANT'])

export const memberRelationSchema = z.enum([
  'OWNER',
  'CO_OWNER',
  'SPOUSE',
  'CHILD',
  'PARENT',
  'TENANT',
  'OTHER',
])

export const petSpeciesSchema = z.enum(['DOG', 'CAT', 'BIRD', 'OTHER'])

export const flatMemberSchema = z.object({
  id: z.string().min(1),
  fullName: z.string(),
  relation: memberRelationSchema,
  phone: z.string().nullable(),
  isPrimaryContact: z.boolean(),
  isEmergencyContact: z.boolean(),
})

export const flatPetSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  species: petSpeciesSchema,
  breed: z.string().nullable(),
  vaccinationValidUntil: z.string().nullable(),
})

export const flatEmergencyContactSchema = z.object({
  id: z.string().min(1),
  contactName: z.string(),
  relation: z.string(),
  phone: z.string(),
})

export const flatDirectoryDetailSchema = z.object({
  id: z.string().min(1),
  wing: z.string(),
  flatNumber: z.string(),
  occupancyStatus: occupancyStatusSchema,
  members: z.array(flatMemberSchema),
  pets: z.array(flatPetSchema),
  emergencyContacts: z.array(flatEmergencyContactSchema),
})

export type OccupancyStatus = z.infer<typeof occupancyStatusSchema>
export type MemberRelation = z.infer<typeof memberRelationSchema>
export type PetSpecies = z.infer<typeof petSpeciesSchema>
export type FlatMember = z.infer<typeof flatMemberSchema>
export type FlatPet = z.infer<typeof flatPetSchema>
export type FlatEmergencyContact = z.infer<typeof flatEmergencyContactSchema>
export type FlatDirectoryDetail = z.infer<typeof flatDirectoryDetailSchema>

export type AddMemberInput = {
  fullName: string
  relation: MemberRelation
  phone?: string
  isPrimaryContact?: boolean
  isEmergencyContact?: boolean
}

export type AddPetInput = {
  name: string
  species: PetSpecies
  breed?: string
  vaccinationValidUntil?: string
}

export type AddEmergencyContactInput = {
  contactName: string
  relation: string
  phone: string
}
