import { AuthService } from '@/core/auth/AuthService'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { DevicePushService } from '@/core/notifications/DevicePushService'

const society = {
  baseUrl: 'https://api.example.com',
  societyCode: 'DEMO01',
  societyName: 'Demo Society',
  defaultLocale: 'en',
  selfRegistrationEnabled: true,
}

const me = {
  id: '11111111-1111-4111-8111-111111111111',
  displayName: 'Resident',
  role: 'RESIDENT' as const,
  flatId: '22222222-2222-4222-8222-222222222222',
  preferredLocale: 'en',
}

function createStore(): IAuthSessionStore {
  let access: string | null = null
  let refresh: string | null = 'refresh-token'
  let societyConfig = society
  let user: (typeof me & { role: 'RESIDENT' }) | null = null
  return {
    getAccessToken: () => access,
    setAccessToken: (token) => {
      access = token
    },
    getUser: () => user,
    setUser: (next) => {
      user = next
    },
    loadRefreshToken: async () => refresh,
    saveRefreshToken: async (token) => {
      refresh = token
    },
    loadSocietyConfig: async () => societyConfig,
    saveSocietyConfig: async (config) => {
      societyConfig = config
    },
    clearSession: async () => {
      access = null
      refresh = null
    },
    clearSociety: async () => {
      societyConfig = society
    },
  }
}

describe('AuthService', () => {
  it('logs in, restores on cold boot, and logs out while preserving society config', async () => {
    const sessionStore = createStore()
    const mediaCache = { clearAll: jest.fn(), evict: jest.fn(), resolveAuthenticatedUri: jest.fn() }
    const pushService = {
      registerCurrentDevice: jest.fn(),
      unregisterCurrentDevice: jest.fn(),
      getPushPermissionSummary: jest.fn(),
    }
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockResolvedValueOnce({
          accessToken: 'access-a',
          expiresIn: 60,
          refreshToken: 'refresh-a',
        })
        .mockResolvedValueOnce(me)
        .mockResolvedValueOnce({
          accessToken: 'access-b',
          expiresIn: 60,
          refreshToken: 'refresh-b',
        })
        .mockResolvedValueOnce(me)
        .mockResolvedValueOnce({ ok: true }),
    }

    const auth = new AuthService(
      http,
      sessionStore,
      mediaCache as unknown as IAuthenticatedMediaCache,
      pushService as unknown as DevicePushService,
    )

    await auth.login({ identifier: 'r@x.com', secret: 'password-1' })
    expect(auth.getSessionUser()?.displayName).toBe('Resident')
    expect(pushService.registerCurrentDevice).toHaveBeenCalled()

    const restored = await auth.restoreSession()
    expect(restored?.displayName).toBe('Resident')

    await auth.logout()
    expect(mediaCache.clearAll).toHaveBeenCalled()
    expect(pushService.unregisterCurrentDevice).toHaveBeenCalled()
    expect(await sessionStore.loadRefreshToken()).toBeNull()
    expect(await sessionStore.loadSocietyConfig()).toEqual(society)
  })
})