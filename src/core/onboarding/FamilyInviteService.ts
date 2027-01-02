import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  clampFamilyMaxUses,
  createdFamilyInviteSchema,
  familyInviteListSchema,
  revokeFamilyInviteSchema,
  type CreatedFamilyInvite,
  type FamilyInvite,
} from '@/core/api/onboardingSchemas'

export class FamilyInviteService {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<FamilyInvite[]> {
    const raw = await this.http.request<unknown>('/api/v1/onboarding/family-invite')
    return familyInviteListSchema.parse(raw).data
  }

  async create(maxUses?: number): Promise<CreatedFamilyInvite> {
    const raw = await this.http.request<unknown>('/api/v1/onboarding/family-invite', {
      method: 'POST',
      body: { maxUses: clampFamilyMaxUses(maxUses) },
    })
    return createdFamilyInviteSchema.parse(raw)
  }

  async revoke(inviteId: string): Promise<void> {
    const raw = await this.http.request<unknown>(
      `/api/v1/onboarding/family-invite/${encodeURIComponent(inviteId)}`,
      { method: 'DELETE' },
    )
    if (raw !== undefined) {
      revokeFamilyInviteSchema.parse(raw)
    }
  }
}
