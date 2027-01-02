import { FamilyInviteService } from '@/core/onboarding/FamilyInviteService'
import { clampFamilyMaxUses } from '@/core/api/onboardingSchemas'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const created = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  rawCode: 'ABCD2345',
  familyQrPayload: 'OPENGATE:FAMILY:v1:eyJ1IjoiaHR0cHM6Ly9leGFtcGxlLmNvbSJ9',
  maxUses: 4,
  expiresAt: '2026-01-03T00:00:00.000Z',
}

describe('FamilyInviteService maxUses clamp', () => {
  it('clamps maxUses to integers 1..6 including non-finite input', async () => {
    expect(clampFamilyMaxUses(0)).toBe(1)
    expect(clampFamilyMaxUses(-3)).toBe(1)
    expect(clampFamilyMaxUses(1.9)).toBe(1)
    expect(clampFamilyMaxUses(6.2)).toBe(6)
    expect(clampFamilyMaxUses(9)).toBe(6)
    expect(clampFamilyMaxUses(Number.NaN)).toBe(4)
    expect(clampFamilyMaxUses(Number.POSITIVE_INFINITY)).toBe(6)
    const http: IHttpClient = { request: jest.fn().mockResolvedValue(created) }
    await new FamilyInviteService(http).create(Number.NaN)
    expect(http.request).toHaveBeenCalledWith('/api/v1/onboarding/family-invite', {
      method: 'POST',
      body: { maxUses: 4 },
    })
  })

  it('rejects malformed create payloads and bare list arrays', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ ...created, familyQrPayload: 'OPENGATE:PASS:v1:nope' })
        .mockResolvedValueOnce([{ id: created.id }]),
    }
    const service = new FamilyInviteService(http)
    await expect(service.create(4)).rejects.toThrow()
    await expect(service.list()).rejects.toThrow()
  })
})
