import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { HttpRequestOptions, IHttpClient } from '@/core/interfaces/IHttpClient'
import type { INetworkMonitor } from '@/core/interfaces/INetworkMonitor'
import {
  ApiRequestError,
  offlineApiError,
  parseApiErrorMessage,
  timeoutApiError,
} from '@/core/http/apiErrorMessage'
import { isAuthRetryExcluded, joinUrl, normalizeBaseUrl, requiresNativeClientHeader } from '@/core/http/urlUtils'
import { loginResponseSchema } from '@/core/api/authSchemas'

const DEFAULT_TIMEOUT_MS = 30_000
const NATIVE_CLIENT_HEADER = 'native'

type ApiClientDeps = {
  sessionStore: IAuthSessionStore
  networkMonitor: INetworkMonitor
}

export class ApiClient implements IHttpClient {
  private refreshInFlight: Promise<boolean> | null = null

  constructor(private readonly deps: ApiClientDeps) {}

  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const online = await this.deps.networkMonitor.isOnline()
    if (!online) {
      throw offlineApiError()
    }
    return this.requestInternal<T>(path, options, false)
  }

  private async requestInternal<T>(
    path: string,
    options: HttpRequestOptions,
    retried: boolean,
  ): Promise<T> {
    const baseUrl = await this.resolveBaseUrl(options.baseUrl)
    const url = joinUrl(baseUrl, path)
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers ?? {}),
    }
    if (requiresNativeClientHeader(path)) {
      headers['X-OpenGate-Client'] = NATIVE_CLIENT_HEADER
    }
    if (!options.skipAuth) {
      const token = this.deps.sessionStore.getAccessToken()
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }
    }
    let body: BodyInit | undefined
    if (options.bodyForm !== undefined) {
      body = options.bodyForm
    } else if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(options.body)
    }
    const controller = new AbortController()
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response: Response
    try {
      response = await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body,
        signal: controller.signal,
      })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw timeoutApiError()
      }
      throw offlineApiError()
    } finally {
      clearTimeout(timer)
    }
    if (response.status === 401 && !options.skipAuth && !retried && !isAuthRetryExcluded(path)) {
      const refreshed = await this.refreshSessionSingleFlight()
      if (refreshed) {
        return this.requestInternal<T>(path, options, true)
      }
      await this.deps.sessionStore.clearSession()
      throw new ApiRequestError('Session expired — sign in again.', 401)
    }
    const raw = await response.text()
    if (!response.ok) {
      throw parseApiErrorMessage(response.status, raw)
    }
    if (raw.length === 0) {
      return undefined as T
    }
    try {
      return JSON.parse(raw) as T
    } catch {
      throw parseApiErrorMessage(response.status, raw)
    }
  }

  private async resolveBaseUrl(override?: string): Promise<string> {
    if (override) {
      return normalizeBaseUrl(override)
    }
    const config = await this.deps.sessionStore.loadSocietyConfig()
    if (!config?.baseUrl) {
      throw new ApiRequestError('Society is not bound yet.', null, 'NO_SOCIETY')
    }
    return normalizeBaseUrl(config.baseUrl)
  }

  private refreshSessionSingleFlight(): Promise<boolean> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.performRefresh().finally(() => {
        this.refreshInFlight = null
      })
    }
    return this.refreshInFlight
  }

  private async performRefresh(): Promise<boolean> {
    const refreshToken = await this.deps.sessionStore.loadRefreshToken()
    if (!refreshToken) {
      return false
    }
    const baseUrl = await this.resolveBaseUrl()
    const url = joinUrl(baseUrl, '/api/v1/auth/refresh')
    let response: Response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-OpenGate-Client': NATIVE_CLIENT_HEADER,
        },
        body: JSON.stringify({ refreshToken }),
      })
    } catch {
      return false
    }
    const raw = await response.text()
    if (!response.ok) {
      return false
    }
    try {
      const parsed = loginResponseSchema.parse(JSON.parse(raw))
      this.deps.sessionStore.setAccessToken(parsed.accessToken)
      if (parsed.refreshToken) {
        await this.deps.sessionStore.saveRefreshToken(parsed.refreshToken)
      }
      return true
    } catch {
      return false
    }
  }
}