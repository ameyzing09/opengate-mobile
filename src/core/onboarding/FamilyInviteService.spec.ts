import { FamilyInviteService } from '@/core/onboarding/FamilyInviteService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const invite = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  maxUses: 4,
  usesCount: 1,
  expiresAt: '2026-01-03T00:00:00.000Z',
  revokedAt: null,
  createdAt: '2026-01-02T00:00:00.000Z',
}

const created = {
  id: invite.id,
  rawCode: 'ABCD2345',
  familyQrPayload: 'OPENGATE:FAMILY:v1:eyJ1IjoiaHR0cHM6Ly9leGFtcGxlLmNvbSJ9',
  maxUses: 4,
  expiresAt: invite.expiresAt,
}

describe('FamilyInviteService', () => {
  it('parses the wrappedListSchema list envelope', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({ data: [invite], version: '0.9.0' }),
    }
    const rows = await new FamilyInviteService(http).list()
    expect(rows).toHaveLength(1)
    expect(rows[0]?.usesCount).toBe(1)
    expect(http.request).toHaveBeenCalledWith('/api/v1/onboarding/family-invite')
  })

  it('creates an invite with a clamped maxUses and FAMILY QR payload', async () => {
    const http: IHttpClient = { request: jest.fn().mockResolvedValue(created) }
    const row = await new FamilyInviteService(http).create(9)
    expect(row.familyQrPayload.startsWith('OPENGATE:FAMILY:v1:')).toBe(true)
    expect(http.request).toHaveBeenCalledWith('/api/v1/onboarding/family-invite', {
      method: 'POST',
      body: { maxUses: 6 },
    })
  })

  it('defaults maxUses to 4 and revokes an invite', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValueOnce(created).mockResolvedValueOnce({ ok: true }),
    }
    const service = new FamilyInviteService(http)
    await service.create()
    await service.revoke(invite.id)
    expect(http.request).toHaveBeenNthCalledWith(1, '/api/v1/onboarding/family-invite', {
      method: 'POST',
      body: { maxUses: 4 },
    })
    expect(http.request).toHaveBeenNthCalledWith(
      2,
      `/api/v1/onboarding/family-invite/${invite.id}`,
      { method: 'DELETE' },
    )
  })

  it('rejects a bare list array and propagates errors', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce([invite])
        .mockRejectedValueOnce(new ApiRequestError('gone', 404)),
    }
    const service = new FamilyInviteService(http)
    await expect(service.list()).rejects.toThrow()
    await expect(service.revoke(invite.id)).rejects.toMatchObject({ status: 404 })
  })
})
