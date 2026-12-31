export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface HttpRequestOptions {
  method?: HttpMethod
  headers?: Record<string, string>
  body?: unknown
  bodyForm?: FormData
  skipAuth?: boolean
  baseUrl?: string
  timeoutMs?: number
}

export interface IHttpClient {
  request<T>(path: string, options?: HttpRequestOptions): Promise<T>
}