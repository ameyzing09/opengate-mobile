import { NoticesService } from '@/core/notices/NoticesService'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const noticeRow = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Water shutdown',
  body: 'Tomorrow 10–2',
  category: 'MAINTENANCE' as const,
  isPinned: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  hasRead: false,
}

describe('NoticesService', () => {
  it('parses wrappedListSchema envelopes and paginated items', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({ data: [noticeRow], version: '0.5.0' })
        .mockResolvedValueOnce({ items: [noticeRow], page: 1, limit: 50, total: 1 }),
    }
    const service = new NoticesService(http)
    const wrapped = await service.list()
    expect(wrapped).toHaveLength(1)
    expect(wrapped[0]?.title).toBe('Water shutdown')
    const paged = await service.list()
    expect(paged[0]?.isPinned).toBe(true)
  })

  it('posts an idempotent markRead receipt', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({
        noticeId: noticeRow.id,
        hasRead: true,
        readAt: '2026-01-02T12:00:00.000Z',
      }),
    }
    const service = new NoticesService(http)
    const receipt = await service.markRead(noticeRow.id)
    expect(receipt.hasRead).toBe(true)
    expect(http.request).toHaveBeenCalledWith(
      `/api/v1/notices/${noticeRow.id}/read`,
      { method: 'POST' },
    )
  })
})
