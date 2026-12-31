export interface IAuthSessionStore {
  getAccessToken(): string | null
  setAccessToken(token: string | null): void
  loadRefreshToken(): Promise<string | null>
  saveRefreshToken(token: string | null): Promise<void>
  clearSession(): Promise<void>
}