import { DirectoryService } from '@/core/directory/DirectoryService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const flatId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const member = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  fullName: 'Asha',
  relation: 'SPOUSE' as const,
  phone: null,
  isPrimaryContact: false,
  isEmergencyContact: false,
}
const pet = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  name: 'Bruno',
  species: 'DOG' as const,
  breed: 'Indie',
  vaccinationValidUntil: '2026-12-31T00:00:00.000Z',
}
const contact = {
  id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  contactName: 'Ravi',
  relation: 'Brother',
  phone: '9000000000',
}
const detail = {
  id: flatId,
  wing: 'B',
  flatNumber: '304',
  occupancyStatus: 'OCCUPIED' as const,
  members: [member],
  pets: [pet],
  emergencyContacts: [contact],
}

describe('DirectoryService', () => {
  it('parses my-flat summary with members, pets, and contacts', async () => {
    const http: IHttpClient = { request: jest.fn().mockResolvedValue(detail) }
    const row = await new DirectoryService(http).getMyFlat()
    expect(row.flatNumber).toBe('304')
    expect(row.members).toHaveLength(1)
    expect(row.pets[0]?.name).toBe('Bruno')
    expect(row.emergencyContacts[0]?.contactName).toBe('Ravi')
    expect(http.request).toHaveBeenCalledWith('/api/v1/directory/my-flat')
  })

  it('adds and deletes members, pets, and emergency contacts', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce(member)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(pet)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(contact)
        .mockResolvedValueOnce(undefined),
    }
    const service = new DirectoryService(http)
    await expect(
      service.addMember(flatId, { fullName: 'Asha', relation: 'SPOUSE', phone: '' }),
    ).resolves.toMatchObject({ id: member.id })
    await service.deleteMember(flatId, member.id)
    await expect(
      service.addPet(flatId, { name: 'Bruno', species: 'DOG', breed: 'Indie' }),
    ).resolves.toMatchObject({ id: pet.id })
    await service.deletePet(flatId, pet.id)
    await expect(
      service.addEmergencyContact(flatId, {
        contactName: 'Ravi',
        relation: 'Brother',
        phone: '9000000000',
      }),
    ).resolves.toMatchObject({ id: contact.id })
    await service.deleteEmergencyContact(flatId, contact.id)
    expect(http.request).toHaveBeenNthCalledWith(
      1,
      `/api/v1/directory/flats/${flatId}/members`,
      { method: 'POST', body: { fullName: 'Asha', relation: 'SPOUSE' } },
    )
  })

  it('propagates API errors', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockRejectedValue(new ApiRequestError('offline', null, 'OFFLINE')),
    }
    await expect(new DirectoryService(http).getMyFlat()).rejects.toMatchObject({
      code: 'OFFLINE',
    })
  })
})
