import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { SocietyConfig } from '@/core/domain/society'
import {
  activateResponseSchema,
  flatsStructureResponseSchema,
  guardRedeemRequestSchema,
  guardRedeemResponseSchema,
  registerResponseSchema,
  societyInfoSchema,
  type ActivateAccountRequest,
  type GuardRedeemResponse,
  type RegisterRequestPayload,
  type SocietyInfo,
} from '@/core/api/onboardingSchemas'
import { AuthService } from '@/core/auth/AuthService'

export class OnboardingService {
  constructor(
    private readonly http: IHttpClient,
    private readonly auth: AuthService,
  ) {}

  async fetchSocietyInfo(baseUrl: string): Promise<SocietyInfo> {
    const raw = await this.http.request<unknown>('/api/v1/public/society-info', {
      skipAuth: true,
      baseUrl,
    })
    return societyInfoSchema.parse(raw)
  }

  async fetchPublicFlatsStructure(societyCode: string) {
    const raw = await this.http.request<unknown>(
      `/api/v1/public/flats-structure?societyCode=${encodeURIComponent(societyCode)}`,
      { skipAuth: true },
    )
    return flatsStructureResponseSchema.parse(raw).data
  }

  async activate(payload: ActivateAccountRequest) {
    const raw = await this.http.request<unknown>('/api/v1/onboarding/activate', {
      method: 'POST',
      body: payload,
    })
    const tokens = activateResponseSchema.parse(raw)
    await this.auth.applyLoginTokens(tokens)
    await this.auth.registerPushAfterAuth()
    return tokens
  }

  async submitRegistrationRequest(payload: RegisterRequestPayload) {
    const raw = await this.http.request<unknown>('/api/v1/onboarding/register-request', {
      method: 'POST',
      body: payload,
    })
    return registerResponseSchema.parse(raw)
  }

  async redeemGuardProvisionToken(token: string): Promise<GuardRedeemResponse> {
    const body = guardRedeemRequestSchema.parse({ token })
    const raw = await this.http.request<unknown>('/api/v1/onboarding/guard-provision/redeem', {
      method: 'POST',
      body,
      skipAuth: true,
    })
    return guardRedeemResponseSchema.parse(raw)
  }

  societyConfigFromInfo(baseUrl: string, info: SocietyInfo, fallbackName: string): SocietyConfig {
    if (!info.isBootstrapped || !info.societyCode || !info.societyName) {
      throw new Error('Society is not ready for mobile binding')
    }
    return {
      baseUrl,
      societyCode: info.societyCode,
      societyName: info.societyName ?? fallbackName,
      defaultLocale: info.defaultLocale,
      selfRegistrationEnabled: info.selfRegistrationEnabled,
    }
  }
}