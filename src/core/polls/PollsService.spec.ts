import { PollsService } from '@/core/polls/PollsService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const pollRow = {
  id: '22222222-2222-4222-8222-222222222222',
  question: 'Pool open?',
  closesAt: '2026-12-31T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  isClosed: false,
  totalVotes: 0,
  myFlatVotedOptionId: null,
  options: [
    { id: 'opt-yes', label: 'Yes', sortOrder: 0, voteCount: 0 },
    { id: 'opt-no', label: 'No', sortOrder: 1, voteCount: 0 },
  ],
}

describe('PollsService', () => {
  it('parses wrappedListSchema envelopes', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({ data: [pollRow], version: '0.5.0' }),
    }
    const service = new PollsService(http)
    const rows = await service.list()
    expect(rows).toHaveLength(1)
    expect(rows[0]?.question).toBe('Pool open?')
  })

  it('propagates 409 Conflict from vote', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockRejectedValue(new ApiRequestError('Your flat has already voted in this poll', 409)),
    }
    const service = new PollsService(http)
    await expect(service.vote(pollRow.id, 'opt-yes')).rejects.toMatchObject({ status: 409 })
    expect(http.request).toHaveBeenCalledWith(`/api/v1/polls/${pollRow.id}/vote`, {
      method: 'POST',
      body: { optionId: 'opt-yes' },
    })
  })
})
