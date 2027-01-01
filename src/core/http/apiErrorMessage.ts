export class ApiRequestError extends Error {
  readonly status: number | null
  readonly code: string | undefined

  constructor(message: string, status: number | null, code?: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

type NestErrorBody = {
  message?: string | string[]
  statusCode?: number
  error?: string
  code?: string
}

function collectMessage(body: NestErrorBody): string | null {
  if (typeof body.message === 'string' && body.message.length > 0) {
    return body.message
  }
  if (Array.isArray(body.message) && body.message.length > 0) {
    return body.message.join(', ')
  }
  if (typeof body.error === 'string' && body.error.length > 0) {
    return body.error
  }
  return null
}

export function parseApiErrorMessage(status: number, raw: string): ApiRequestError {
  if (status === 502 || status === 504) {
    return new ApiRequestError(
      status === 502 ? 'Gateway error — try again shortly.' : 'Request timed out at the gateway.',
      status,
    )
  }
  try {
    const parsed = JSON.parse(raw) as NestErrorBody
    const msg = collectMessage(parsed)
    const code = typeof parsed.code === 'string' && parsed.code.trim().length > 0
      ? parsed.code.trim()
      : undefined
    if (msg) {
      return new ApiRequestError(msg, status, code)
    }
    if (code) {
      return new ApiRequestError('Request failed — try again.', status, code)
    }
  } catch {
    if (raw.trim().length > 0) {
      return new ApiRequestError(raw.trim(), status)
    }
  }
  if (status === 409) {
    return new ApiRequestError('This action conflicts with existing data.', status, 'CONFLICT')
  }
  if (status === 429) {
    return new ApiRequestError('Too many attempts — wait a moment and retry.', status, 'RATE_LIMIT')
  }
  return new ApiRequestError('Request failed — try again.', status)
}

export function offlineApiError(): ApiRequestError {
  return new ApiRequestError('You appear offline. Check your connection.', null, 'OFFLINE')
}

export function timeoutApiError(): ApiRequestError {
  return new ApiRequestError('Request timed out — try again.', null, 'TIMEOUT')
}

export function fetchFailureError(error: unknown): ApiRequestError {
  if (isTimeoutFetchFailure(error)) {
    return timeoutApiError()
  }
  if (isOfflineFetchFailure(error)) {
    return offlineApiError()
  }
  return new ApiRequestError('Request failed — try again.', null)
}

function fetchFailureMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return ''
  }
  const cause = error.cause instanceof Error ? error.cause.message : ''
  return `${error.message} ${cause}`.toLowerCase()
}

function isTimeoutFetchFailure(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') {
    return true
  }
  return fetchFailureMessage(error).includes('aborted')
}

function isOfflineFetchFailure(error: unknown): boolean {
  const message = fetchFailureMessage(error)
  if (
    message.includes('formdata') ||
    message.includes('blob') ||
    message.includes('bodyinit')
  ) {
    return false
  }
  if (!(error instanceof Error)) {
    return true
  }
  return (
    error.name === 'FetchError' ||
    message.startsWith('fetch failed:') ||
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('network error')
  )
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Request failed — try again.'
}