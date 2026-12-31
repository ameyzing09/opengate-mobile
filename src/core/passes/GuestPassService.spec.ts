import { GuestPassService } from '@/core/passes/GuestPassService'
import { parseGuestPassQr } from '@/core/passes/passSchemas'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const FLAT = '22222222-2222-4222-8222-222222222222'
const PASS_ID = '33333333-3333-4333-8333-333333333333'

const passRow = {
  id: PASS_ID,
  guestName: 'Aarav',
  status: 'ACTIVE' as const,
  validFrom: '2026-01-01T10:00:00.000Z',
  validUntil: '2026-01-02T10:00:00.000Z',
  createdAt: '2026-01-01T09:00:00.000Z',
  otpCode: '482913',
  qrPayload: `OPENGATE:PASS:${FLAT}:482913`,
}

describe('GuestPassService', () => {
  it('parses wrapped and bare pass lists', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ data: [passRow], version: '1' })
        .mockResolvedValueOnce([passRow]),
    }
    const service = new GuestPassService(http)
    const wrapped = await service.list()
    expect(wrapped).toHaveLength(1)
    expect(wrapped[0]?.otpCode).toBe('482913')
    const bare = await service.list()
    expect(bare[0]?.guestName).toBe('Aarav')
  })

  it('parseGuestPassQr handles valid, malformed, and empty input', () => {
    expect(parseGuestPassQr(`OPENGATE:PASS:${FLAT}:482913`)).toEqual({
      ok: true,
      flatId: FLAT,
      otpCode: '482913',
    })
    expect(parseGuestPassQr('')).toEqual({ ok: false })
    expect(parseGuestPassQr('OPENGATE:PASS:bad')).toEqual({ ok: false })
    expect(parseGuestPassQr(`OPENGATE:PASS:${FLAT}:12`)).toEqual({ ok: false })
  })

  it('propagates verify 404 and revoke 409 errors', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockRejectedValueOnce(new ApiRequestError('Guest pass not found', 404))
        .mockRejectedValueOnce(new ApiRequestError('Guest pass is already used or revoked', 409)),
    }
    const service = new GuestPassService(http)
    await expect(service.verify({ flatId: FLAT, otpCode: '000000' })).rejects.toMatchObject({
      status: 404,
    })
    await expect(service.revoke(PASS_ID)).rejects.toMatchObject({ status: 409 })
  })
})