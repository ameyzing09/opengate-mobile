import { gateEntrySchema, type GateEntry } from '@/core/api/gateSchemas'
import { parseWrappedList } from '@/core/http/parseWrappedList'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  guestPassSchema,
  verifyGuestPassRequestSchema,
  type GuestPass,
} from '@/core/passes/passSchemas'

export type CreateGuestPassInput = {
  guestName: string
  validFrom: string
  validUntil: string
}

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function createBody(input: CreateGuestPassInput): Record<string, string> {
  const guestName = omitEmpty(input.guestName)
  if (!guestName) {
    throw new Error('Guest name is required')
  }
  return {
    guestName,
    validFrom: input.validFrom,
    validUntil: input.validUntil,
  }
}

export class GuestPassService {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<GuestPass[]> {
    const raw = await this.http.request<unknown>('/api/v1/gate/passes')
    return parseWrappedList(guestPassSchema, raw)
  }

  async create(input: CreateGuestPassInput): Promise<GuestPass> {
    const raw = await this.http.request<unknown>('/api/v1/gate/passes', {
      method: 'POST',
      body: createBody(input),
    })
    return guestPassSchema.parse(raw)
  }

  async revoke(passId: string): Promise<GuestPass> {
    const raw = await this.http.request<unknown>(
      `/api/v1/gate/passes/${encodeURIComponent(passId)}`,
      { method: 'DELETE' },
    )
    return guestPassSchema.parse(raw)
  }

  async verify(input: { flatId: string; otpCode: string }): Promise<GateEntry> {
    const body = verifyGuestPassRequestSchema.parse(input)
    const raw = await this.http.request<unknown>('/api/v1/gate/passes/verify', {
      method: 'POST',
      body,
    })
    return gateEntrySchema.parse(raw)
  }
}