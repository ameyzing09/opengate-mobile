import { isIsoDate } from '@/core/http/isoDate'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  flatDirectoryDetailSchema,
  flatEmergencyContactSchema,
  flatMemberSchema,
  flatPetSchema,
  type AddEmergencyContactInput,
  type AddMemberInput,
  type AddPetInput,
  type FlatDirectoryDetail,
  type FlatEmergencyContact,
  type FlatMember,
  type FlatPet,
} from '@/core/directory/directorySchemas'

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function memberBody(input: AddMemberInput): Record<string, string | boolean> {
  const fullName = omitEmpty(input.fullName)
  if (!fullName) {
    throw new Error('Member name is required')
  }
  const body: Record<string, string | boolean> = {
    fullName,
    relation: input.relation,
  }
  const phone = omitEmpty(input.phone)
  if (phone) body.phone = phone
  if (input.isPrimaryContact !== undefined) body.isPrimaryContact = input.isPrimaryContact
  if (input.isEmergencyContact !== undefined) body.isEmergencyContact = input.isEmergencyContact
  return body
}

function petBody(input: AddPetInput): Record<string, string> {
  const name = omitEmpty(input.name)
  if (!name) {
    throw new Error('Pet name is required')
  }
  const body: Record<string, string> = { name, species: input.species }
  const breed = omitEmpty(input.breed)
  if (breed) body.breed = breed
  const vaccinationValidUntil = omitEmpty(input.vaccinationValidUntil)
  if (vaccinationValidUntil) {
    if (!isIsoDate(vaccinationValidUntil)) {
      throw new Error('Vaccination date must use YYYY-MM-DD')
    }
    body.vaccinationValidUntil = vaccinationValidUntil
  }
  return body
}

function contactBody(input: AddEmergencyContactInput): Record<string, string> {
  const contactName = omitEmpty(input.contactName)
  const relation = omitEmpty(input.relation)
  const phone = omitEmpty(input.phone)
  if (!contactName || !relation || !phone) {
    throw new Error('Contact name, relation, and phone are required')
  }
  return { contactName, relation, phone }
}

export class DirectoryService {
  constructor(private readonly http: IHttpClient) {}

  async getMyFlat(): Promise<FlatDirectoryDetail> {
    const raw = await this.http.request<unknown>('/api/v1/directory/my-flat')
    return flatDirectoryDetailSchema.parse(raw)
  }

  async addMember(flatId: string, input: AddMemberInput): Promise<FlatMember> {
    const raw = await this.http.request<unknown>(
      `/api/v1/directory/flats/${encodeURIComponent(flatId)}/members`,
      { method: 'POST', body: memberBody(input) },
    )
    return flatMemberSchema.parse(raw)
  }

  async deleteMember(flatId: string, memberId: string): Promise<void> {
    await this.http.request<unknown>(
      `/api/v1/directory/flats/${encodeURIComponent(flatId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' },
    )
  }

  async addPet(flatId: string, input: AddPetInput): Promise<FlatPet> {
    const raw = await this.http.request<unknown>(
      `/api/v1/directory/flats/${encodeURIComponent(flatId)}/pets`,
      { method: 'POST', body: petBody(input) },
    )
    return flatPetSchema.parse(raw)
  }

  async deletePet(flatId: string, petId: string): Promise<void> {
    await this.http.request<unknown>(
      `/api/v1/directory/flats/${encodeURIComponent(flatId)}/pets/${encodeURIComponent(petId)}`,
      { method: 'DELETE' },
    )
  }

  async addEmergencyContact(
    flatId: string,
    input: AddEmergencyContactInput,
  ): Promise<FlatEmergencyContact> {
    const raw = await this.http.request<unknown>(
      `/api/v1/directory/flats/${encodeURIComponent(flatId)}/emergency-contacts`,
      { method: 'POST', body: contactBody(input) },
    )
    return flatEmergencyContactSchema.parse(raw)
  }

  async deleteEmergencyContact(flatId: string, contactId: string): Promise<void> {
    await this.http.request<unknown>(
      `/api/v1/directory/flats/${encodeURIComponent(flatId)}/emergency-contacts/${encodeURIComponent(contactId)}`,
      { method: 'DELETE' },
    )
  }
}
