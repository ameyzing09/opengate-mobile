import * as SecureStore from 'expo-secure-store'
import type { AuthUser } from '@/core/domain/auth'
import type { SocietyConfig } from '@/core/domain/society'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'

const REFRESH_KEY = 'opengate.refresh_token'
const SOCIETY_KEY = 'opengate.society_config'

export class SecureAuthSessionStore implements IAuthSessionStore {
  private accessToken: string | null = null
  private user: AuthUser | null = null

  getAccessToken(): string | null {
    return this.accessToken
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token
  }

  getUser(): AuthUser | null {
    return this.user
  }

  setUser(user: AuthUser | null): void {
    this.user = user
  }

  async loadRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_KEY)
  }

  async saveRefreshToken(token: string | null): Promise<void> {
    if (!token) {
      await SecureStore.deleteItemAsync(REFRESH_KEY)
      return
    }
    await SecureStore.setItemAsync(REFRESH_KEY, token)
  }

  async loadSocietyConfig(): Promise<SocietyConfig | null> {
    const raw = await SecureStore.getItemAsync(SOCIETY_KEY)
    if (!raw) {
      return null
    }
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object') {
        return null
      }
      const row = parsed as Record<string, unknown>
      if (
        typeof row.baseUrl === 'string' &&
        typeof row.societyCode === 'string' &&
        typeof row.societyName === 'string' &&
        typeof row.defaultLocale === 'string' &&
        typeof row.selfRegistrationEnabled === 'boolean'
      ) {
        return {
          baseUrl: row.baseUrl,
          societyCode: row.societyCode,
          societyName: row.societyName,
          defaultLocale: row.defaultLocale,
          selfRegistrationEnabled: row.selfRegistrationEnabled,
        }
      }
      return null
    } catch {
      return null
    }
  }

  async saveSocietyConfig(config: SocietyConfig): Promise<void> {
    await SecureStore.setItemAsync(SOCIETY_KEY, JSON.stringify(config))
  }

  async clearSession(): Promise<void> {
    this.accessToken = null
    this.user = null
    await SecureStore.deleteItemAsync(REFRESH_KEY)
  }

  async clearSociety(): Promise<void> {
    await SecureStore.deleteItemAsync(SOCIETY_KEY)
  }
}