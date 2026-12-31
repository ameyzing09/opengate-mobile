import { loginResponseSchema, logoutRequestSchema, meResponseSchema } from '@/core/api/authSchemas'
import type { AuthUser } from '@/core/domain/auth'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { DevicePushService } from '@/core/notifications/DevicePushService'

export type LoginInput = {
  identifier: string
  secret: string
  deviceLabel?: string
}

export class AuthService {
  constructor(
    private readonly http: IHttpClient,
    private readonly sessionStore: IAuthSessionStore,
    private readonly mediaCache: IAuthenticatedMediaCache,
    private readonly pushService: DevicePushService,
  ) {}

  getSessionUser(): AuthUser | null {
    return this.sessionStore.getUser()
  }

  async restoreSession(): Promise<AuthUser | null> {
    const refreshToken = await this.sessionStore.loadRefreshToken()
    const society = await this.sessionStore.loadSocietyConfig()
    if (!refreshToken || !society) {
      return null
    }
    try {
      const raw = await this.http.request<unknown>('/api/v1/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        skipAuth: true,
      })
      const tokens = loginResponseSchema.parse(raw)
      await this.applyLoginTokens(tokens)
      await this.registerPushAfterAuth()
      return this.sessionStore.getUser()
    } catch {
      await this.sessionStore.clearSession()
      return null
    }
  }

  async login(input: LoginInput): Promise<AuthUser> {
    const raw = await this.http.request<unknown>('/api/v1/auth/login', {
      method: 'POST',
      body: input,
      skipAuth: true,
    })
    const tokens = loginResponseSchema.parse(raw)
    await this.applyLoginTokens(tokens)
    await this.pushService.registerCurrentDevice(input.deviceLabel)
    const user = this.sessionStore.getUser()
    if (!user) {
      throw new Error('Profile missing after login')
    }
    return user
  }

  async registerPushAfterAuth(): Promise<void> {
    await this.pushService.registerCurrentDevice()
  }

  async applyLoginTokens(tokens: { accessToken: string; refreshToken?: string }) {
    this.sessionStore.setAccessToken(tokens.accessToken)
    if (tokens.refreshToken) {
      await this.sessionStore.saveRefreshToken(tokens.refreshToken)
    }
    const meRaw = await this.http.request<unknown>('/api/v1/auth/me')
    const me = meResponseSchema.parse(meRaw)
    const user: AuthUser = {
      id: me.id,
      displayName: me.displayName,
      role: me.role,
      flatId: me.flatId,
      preferredLocale: me.preferredLocale,
    }
    this.sessionStore.setUser(user)
  }

  async logout(): Promise<void> {
    const refreshToken = await this.sessionStore.loadRefreshToken()
    await this.pushService.unregisterCurrentDevice()
    if (refreshToken) {
      try {
        const body = logoutRequestSchema.parse({ refreshToken })
        await this.http.request('/api/v1/auth/logout', {
          method: 'POST',
          body,
          skipAuth: true,
        })
      } catch {
        // Best-effort server revocation.
      }
    }
    await this.sessionStore.clearSession()
    await this.mediaCache.clearAll()
  }
}