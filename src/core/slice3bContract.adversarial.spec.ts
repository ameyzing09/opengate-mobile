import { DirectoryService } from '@/core/directory/DirectoryService'
import { FamilyInviteService } from '@/core/onboarding/FamilyInviteService'
import { KycService } from '@/core/kyc/KycService'
import { LedgerService } from '@/core/ledger/LedgerService'
import { HandoverService } from '@/core/handover/HandoverService'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const sessionStore = {
  loadSocietyConfig: jest.fn().mockResolvedValue({
    baseUrl: 'https://api.example.com',
    societyCode: 'D',
    societyName: 'D',
    defaultLocale: 'en',
    selfRegistrationEnabled: true,
  }),
} as unknown as IAuthSessionStore

const mediaCache: IAuthenticatedMediaCache = {
  resolveAuthenticatedUri: jest.fn(),
  evict: jest.fn(),
  clearAll: jest.fn(),
}

describe('Slice 3B contract envelopes and payloads', () => {
  it('fails closed on malformed or bare-array list envelopes', async () => {
    const bare: IHttpClient = { request: jest.fn().mockResolvedValue([]) }
    const malformed: IHttpClient = { request: jest.fn().mockResolvedValue({ items: 'nope' }) }
    await expect(new FamilyInviteService(bare).list()).rejects.toThrow()
    await expect(new KycService(bare, sessionStore, mediaCache).listLeases()).rejects.toThrow()
    await expect(new KycService(malformed, sessionStore, mediaCache).listDocuments()).rejects.toThrow()
    await expect(new LedgerService(bare, sessionStore, mediaCache).listExpenses()).rejects.toThrow()
    await expect(
      new HandoverService(malformed, sessionStore, mediaCache).listPublicDocuments(),
    ).rejects.toThrow()
    await expect(new DirectoryService(bare).getMyFlat()).rejects.toThrow()
    await expect(
      new LedgerService(
        { request: jest.fn().mockResolvedValue({ data: [] }) },
        sessionStore,
        mediaCache,
      ).getMyFlatLedger(),
    ).rejects.toThrow()
  })

  it('omits empty optional strings on directory POST bodies', async () => {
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
      breed: null,
      vaccinationValidUntil: null,
    }
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValueOnce(member).mockResolvedValueOnce(pet),
    }
    const directory = new DirectoryService(http)
    await directory.addMember('flat-1', { fullName: 'Asha', relation: 'SPOUSE', phone: '  ' })
    await directory.addPet('flat-1', {
      name: 'Bruno',
      species: 'DOG',
      breed: '',
      vaccinationValidUntil: '   ',
    })
    expect(http.request).toHaveBeenNthCalledWith(1, '/api/v1/directory/flats/flat-1/members', {
      method: 'POST',
      body: { fullName: 'Asha', relation: 'SPOUSE' },
    })
    expect(http.request).toHaveBeenNthCalledWith(2, '/api/v1/directory/flats/flat-1/pets', {
      method: 'POST',
      body: { name: 'Bruno', species: 'DOG' },
    })
  })
})
