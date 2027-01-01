import { ApiClient } from '@/core/http/ApiClient'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { INetworkMonitor } from '@/core/interfaces/INetworkMonitor'

const society = {
  baseUrl: 'https://api.example.com',
  societyCode: 'DEMO01',
  societyName: 'Demo',
  defaultLocale: 'en',
  selfRegistrationEnabled: true,
}

function createSessionStore(overrides: Partial<IAuthSessionStore> = {}): IAuthSessionStore {
  let access: string | null = 'access-1'
  return {
    getAccessToken: () => access,
    setAccessToken: (token) => {
      access = token
    },
    getUser: () => null,
    setUser: () => undefined,
    loadRefreshToken: async () => 'refresh-1',
    saveRefreshToken: async () => undefined,
    loadSocietyConfig: async () => society,
    saveSocietyConfig: async () => undefined,
    clearSession: async () => {
      access = null
    },
    clearSociety: async () => undefined,
    ...overrides,
  }
}

const onlineMonitor: INetworkMonitor = {
  isOnline: async () => true,
  subscribe: () => () => undefined,
}

describe('ApiClient', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it('sends X-OpenGate-Client on auth and activate paths', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ accessToken: 'a', expiresIn: 60, refreshToken: 'r' }),
    })
    global.fetch = fetchMock as unknown as typeof fetch

    const client = new ApiClient({ sessionStore: createSessionStore(), networkMonitor: onlineMonitor })
    await client.request('/api/v1/auth/login', { method: 'POST', body: { identifier: 'x', secret: 'y' }, skipAuth: true })

    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>
    expect(headers['X-OpenGate-Client']).toBe('native')
  })

  it('single-flights concurrent 401 refresh calls', async () => {
    let protectedHits = 0
    const fetchMock = jest
      .fn()
      .mockImplementation(async (url: string) => {
        if (url.endsWith('/api/v1/auth/refresh')) {
          return {
            ok: true,
            status: 201,
            text: async () => JSON.stringify({ accessToken: 'access-2', expiresIn: 60, refreshToken: 'refresh-2' }),
          }
        }
        protectedHits += 1
        if (protectedHits === 1 || protectedHits === 2) {
          return { ok: false, status: 401, text: async () => '{}' }
        }
        return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true }) }
      })
    global.fetch = fetchMock as unknown as typeof fetch

    const client = new ApiClient({ sessionStore: createSessionStore(), networkMonitor: onlineMonitor })
    const results = await Promise.all([
      client.request('/api/v1/gate/entries'),
      client.request('/api/v1/gate/entries'),
    ])
    expect(results).toHaveLength(2)
    const refreshCalls = fetchMock.mock.calls.filter((call) => String(call[0]).endsWith('/api/v1/auth/refresh'))
    expect(refreshCalls).toHaveLength(1)
  })

  it('does not retry 401 loops on auth login and refresh', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ message: 'Unauthorized' }),
    })
    global.fetch = fetchMock as unknown as typeof fetch
    const client = new ApiClient({ sessionStore: createSessionStore(), networkMonitor: onlineMonitor })

    await expect(
      client.request('/api/v1/auth/login', { method: 'POST', body: {}, skipAuth: true }),
    ).rejects.toThrow('Unauthorized')
    await expect(
      client.request('/api/v1/auth/refresh', { method: 'POST', body: {}, skipAuth: true }),
    ).rejects.toThrow('Unauthorized')
    expect(fetchMock.mock.calls).toHaveLength(2)
  })

  it('parses array and string Nest messages plus 409, 429, timeout, offline, and 502', async () => {
    const offlineClient = new ApiClient({
      sessionStore: createSessionStore(),
      networkMonitor: { isOnline: async () => false, subscribe: () => () => undefined },
    })
    await expect(offlineClient.request('/api/v1/auth/me')).rejects.toThrow('offline')

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => JSON.stringify({ message: ['a', 'b'] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        text: async () => '{}',
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        text: async () => '{}',
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        text: async () => '<html>bad gateway</html>',
      })
    global.fetch = fetchMock as unknown as typeof fetch
    const client = new ApiClient({ sessionStore: createSessionStore(), networkMonitor: onlineMonitor })

    await expect(client.request('/api/v1/auth/me')).rejects.toThrow('a, b')
    await expect(client.request('/api/v1/auth/me')).rejects.toThrow('conflicts')
    await expect(client.request('/api/v1/auth/me')).rejects.toThrow('Too many attempts')
    await expect(client.request('/api/v1/auth/me')).rejects.toThrow('Gateway error')

    const abortClient = new ApiClient({ sessionStore: createSessionStore(), networkMonitor: onlineMonitor })
    global.fetch = jest.fn(
      () =>
        new Promise<Response>((_resolve, reject) => {
          const error = new Error('Aborted')
          error.name = 'AbortError'
          reject(error)
        }),
    ) as unknown as typeof fetch
    await expect(
      abortClient.request('/api/v1/auth/me', { timeoutMs: 5 }),
    ).rejects.toThrow('timed out')
  })

  it('does not label a FormData serialization failure as offline', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Unsupported FormDataPart implementation')) as unknown as typeof fetch
    const client = new ApiClient({ sessionStore: createSessionStore(), networkMonitor: onlineMonitor })
    await expect(client.request('/api/v1/helpdesk/photos', { method: 'POST' })).rejects.toThrow(
      'Request failed',
    )
    await expect(client.request('/api/v1/helpdesk/photos', { method: 'POST' })).rejects.not.toThrow(
      'offline',
    )

    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('fetch failed: Unsupported FormDataPart implementation')) as unknown as typeof fetch
    await expect(client.request('/api/v1/helpdesk/photos', { method: 'POST' })).rejects.not.toThrow(
      'offline',
    )

    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('fetch failed: Network request failed')) as unknown as typeof fetch
    await expect(client.request('/api/v1/helpdesk/photos', { method: 'POST' })).rejects.toThrow(
      'offline',
    )
  })
})

