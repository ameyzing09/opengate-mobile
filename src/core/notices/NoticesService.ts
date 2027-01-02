import { parseListPayload } from '@/core/http/parseListPayload'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  noticeReadSchema,
  noticeSchema,
  type Notice,
  type NoticeReadReceipt,
} from '@/core/notices/noticeSchemas'

const LIST_PAGE = 1
const LIST_LIMIT = 50

export class NoticesService {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<Notice[]> {
    const raw = await this.http.request<unknown>(
      `/api/v1/notices?page=${LIST_PAGE}&limit=${LIST_LIMIT}`,
    )
    return parseListPayload(noticeSchema, raw)
  }

  async markRead(noticeId: string): Promise<NoticeReadReceipt> {
    const raw = await this.http.request<unknown>(
      `/api/v1/notices/${encodeURIComponent(noticeId)}/read`,
      { method: 'POST' },
    )
    return noticeReadSchema.parse(raw)
  }
}
