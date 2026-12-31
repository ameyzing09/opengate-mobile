import type { AuthUser } from '@/core/domain/auth'
import type { SocietyConfig } from '@/core/domain/society'

export interface IAuthSessionStore {
  getAccessToken(): string | null
  setAccessToken(token: string | null): void
  getUser(): AuthUser | null
  setUser(user: AuthUser | null): void
  loadRefreshToken(): Promise<string | null>
  saveRefreshToken(token: string | null): Promise<void>
  loadSocietyConfig(): Promise<SocietyConfig | null>
  saveSocietyConfig(config: SocietyConfig): Promise<void>
  clearSession(): Promise<void>
  clearSociety(): Promise<void>
}