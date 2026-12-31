import * as Crypto from 'expo-crypto'
import { DailyHelpService } from '@/core/daily-help/DailyHelpService'
import {
  assertGuardDailyHelpPrivacy,
  type DailyHelpStaff,
} from '@/core/daily-help/dailyHelpSchemas'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
}))

const guardStaff: DailyHelpStaff = {
  id: '11111111-1111-4111-8111-111111111111',
  fullName: 'Ravi',
  role: 'MAID',
  isActive: true,
  currentStatus: 'IN',
  linkedFlats: [{ flatId: '22222222-2222-4222-8222-222222222222', wing: 'B', flatNumber: '304' }],
}

describe('DailyHelpService', () => {
  it('sends UUIDv4 clientIdempotencyKey on checkInOut', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        staffId: guardStaff.id,
        fullName: 'Ravi',
        direction: 'IN',
        recordedAt: '2026-01-01T10:00:00.000Z',
      }),
    }
    const service = new DailyHelpService(http)
    await service.checkInOut({ pinOrQrToken: '482913' })
    expect(Crypto.randomUUID).toHaveBeenCalled()
    expect(http.request).toHaveBeenCalledWith(
      '/api/v1/daily-help/check-in-out',
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({
          clientIdempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          pinOrQrToken: '482913',
        }),
      }),
    )
  })

  it('enforces guard privacy wall on staff list payloads', () => {
    assertGuardDailyHelpPrivacy(guardStaff)
    expect(() =>
      assertGuardDailyHelpPrivacy({ ...guardStaff, phone: '+919999999999' }),
    ).toThrow(/phone/)
  })

  it('parses myFlatLogs envelope', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        data: [
          {
            id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            staffId: guardStaff.id,
            fullName: 'Ravi',
            direction: 'OUT',
            recordedAt: '2026-01-01T18:00:00.000Z',
          },
        ],
      }),
    }
    const service = new DailyHelpService(http)
    const logs = await service.listMyFlatLogs()
    expect(logs).toHaveLength(1)
    expect(logs[0]?.direction).toBe('OUT')
  })
})