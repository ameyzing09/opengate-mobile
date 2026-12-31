import { ApiRequestError } from '@/core/http/apiErrorMessage'

const QUEUEABLE_HTTP_STATUSES = new Set([502, 503, 504])

export function shouldQueueGateEntryOnFailure(error: unknown): boolean {
  if (error instanceof ApiRequestError) {
    if (error.status === null) {
      return true
    }
    return QUEUEABLE_HTTP_STATUSES.has(error.status)
  }
  return true
}