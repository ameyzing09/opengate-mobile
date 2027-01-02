import { wrappedListSchema } from '@/core/http/wrappedListSchema'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'
import {
  helpdeskPhotoKindSchema,
  helpdeskTicketSchema,
  type HelpdeskCategory,
  type HelpdeskPhotoKind,
  type HelpdeskPriority,
  type HelpdeskTicket,
} from '@/core/helpdesk/helpdeskSchemas'
import {
  helpdeskPhotoPath,
  helpdeskPhotoRemoteUrl,
  uploadHelpdeskPhoto,
} from '@/core/helpdesk/helpdeskPhotoApi'

const ticketListSchema = wrappedListSchema(helpdeskTicketSchema)

export type CreateTicketInput = {
  category: HelpdeskCategory
  priority: HelpdeskPriority
  title: string
  description: string
  issuePhotoKey?: string
}

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function createBody(input: CreateTicketInput): Record<string, string> {
  const title = omitEmpty(input.title)
  const description = omitEmpty(input.description)
  if (!title || !description) {
    throw new Error('Title and description are required')
  }
  const body: Record<string, string> = {
    category: input.category,
    priority: input.priority,
    title,
    description,
  }
  const issuePhotoKey = omitEmpty(input.issuePhotoKey)
  if (issuePhotoKey) {
    body.issuePhotoKey = issuePhotoKey
  }
  return body
}

export class HelpdeskService {
  private readonly photoRemoteByKey = new Map<string, string>()

  constructor(
    private readonly http: IHttpClient,
    private readonly photoCompression: IPhotoCompressionService,
    private readonly sessionStore: IAuthSessionStore,
    private readonly mediaCache: IAuthenticatedMediaCache,
  ) {}

  async listTickets(): Promise<HelpdeskTicket[]> {
    const raw = await this.http.request<unknown>('/api/v1/helpdesk/tickets')
    return ticketListSchema.parse(raw).data
  }

  async uploadPhoto(file: string): Promise<string> {
    return uploadHelpdeskPhoto(this.http, this.photoCompression, file)
  }

  async createTicket(input: CreateTicketInput): Promise<HelpdeskTicket> {
    const raw = await this.http.request<unknown>('/api/v1/helpdesk/tickets', {
      method: 'POST',
      body: createBody(input),
    })
    return helpdeskTicketSchema.parse(raw)
  }

  async cancelTicket(ticketId: string): Promise<HelpdeskTicket> {
    const raw = await this.http.request<unknown>(
      `/api/v1/helpdesk/tickets/${encodeURIComponent(ticketId)}/cancel`,
      { method: 'PATCH' },
    )
    return helpdeskTicketSchema.parse(raw)
  }

  async rateTicket(
    ticketId: string,
    rating: number,
    feedback?: string,
  ): Promise<HelpdeskTicket> {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error('Rating must be an integer from 1 to 5')
    }
    const body: { rating: number; ratingComment?: string } = { rating }
    const ratingComment = omitEmpty(feedback)
    if (ratingComment) {
      body.ratingComment = ratingComment
    }
    const raw = await this.http.request<unknown>(
      `/api/v1/helpdesk/tickets/${encodeURIComponent(ticketId)}/rating`,
      { method: 'POST', body },
    )
    return helpdeskTicketSchema.parse(raw)
  }

  getPhotoUrl(ticketId: string, kind: HelpdeskPhotoKind): string {
    return helpdeskPhotoPath(ticketId, helpdeskPhotoKindSchema.parse(kind))
  }

  async fetchPhotoUri(ticketId: string, kind: HelpdeskPhotoKind): Promise<string> {
    const remote = await helpdeskPhotoRemoteUrl(this.sessionStore, ticketId, kind)
    this.photoRemoteByKey.set(`${ticketId}:${kind}`, remote)
    return this.mediaCache.resolveAuthenticatedUri(remote)
  }

  async evictPhoto(ticketId: string, kind: HelpdeskPhotoKind): Promise<void> {
    const key = `${ticketId}:${kind}`
    const remote = this.photoRemoteByKey.get(key)
    if (remote) {
      await this.mediaCache.evict(remote)
      this.photoRemoteByKey.delete(key)
    }
  }
}
