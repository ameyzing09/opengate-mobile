import { parseListPayload } from '@/core/http/parseListPayload'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import { pollSchema, type Poll } from '@/core/polls/pollSchemas'

const LIST_PAGE = 1
const LIST_LIMIT = 50

export class PollsService {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<Poll[]> {
    const raw = await this.http.request<unknown>(
      `/api/v1/polls?page=${LIST_PAGE}&limit=${LIST_LIMIT}`,
    )
    return parseListPayload(pollSchema, raw)
  }

  async vote(pollId: string, optionId: string): Promise<Poll> {
    const raw = await this.http.request<unknown>(
      `/api/v1/polls/${encodeURIComponent(pollId)}/vote`,
      { method: 'POST', body: { optionId } },
    )
    return pollSchema.parse(raw)
  }
}
