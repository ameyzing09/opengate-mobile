export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new Error('Base URL is required')
  }
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    throw new Error('Invalid server URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Server URL must use http or https')
  }
  const path = url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname
  return `${url.origin}${path === '' ? '' : path}`
}

export function joinUrl(baseUrl: string, path: string): string {
  const base = normalizeBaseUrl(baseUrl)
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${base}${suffix}`
}

export function requiresNativeClientHeader(path: string): boolean {
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (normalized === '/api/v1/onboarding/activate') {
    return true
  }
  return normalized.startsWith('/api/v1/auth/')
}

export function isAuthRetryExcluded(path: string): boolean {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return (
    normalized === '/api/v1/auth/login' ||
    normalized === '/api/v1/auth/refresh' ||
    normalized === '/api/v1/auth/logout' ||
    normalized === '/api/v1/onboarding/activate'
  )
}