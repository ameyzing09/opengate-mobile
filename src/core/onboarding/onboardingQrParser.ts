import { z } from 'zod'

const MAX_QR_LENGTH = 4096

const urlField = z
  .string()
  .min(1)
  .refine((value) => {
    try {
      const url = new URL(value)
      return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
      return false
    }
  })

const societyPayloadSchema = z.object({
  u: urlField,
  c: z.string().min(1),
  n: z.string().min(1),
})

const flatPayloadSchema = z.object({
  u: urlField,
  c: z.string().min(1),
  f: z.string().min(1),
  k: z.string().min(8),
})

const guardPayloadSchema = z.object({
  u: urlField,
  c: z.string().min(1),
  t: z.string().min(8),
})

const PREFIX = {
  SOCIETY: 'OPENGATE:SOCIETY:v1:',
  ACTIVATE: 'OPENGATE:ACTIVATE:v1:',
  FAMILY: 'OPENGATE:FAMILY:v1:',
  GUARD: 'OPENGATE:GUARD:v1:',
} as const

export type ParsedOnboardingQr =
  | { kind: 'SOCIETY'; u: string; c: string; n: string }
  | { kind: 'ACTIVATE'; u: string; c: string; f: string; k: string }
  | { kind: 'FAMILY'; u: string; c: string; f: string; k: string }
  | { kind: 'GUARD'; u: string; c: string; t: string }

export type OnboardingQrParseErrorCode =
  | 'EMPTY'
  | 'TOO_LARGE'
  | 'UNKNOWN'
  | 'UNKNOWN_VERSION'
  | 'INVALID_BASE64'
  | 'INVALID_JSON'
  | 'VALIDATION'

export type OnboardingQrParseResult =
  | { ok: true; value: ParsedOnboardingQr }
  | { ok: false; code: OnboardingQrParseErrorCode }

function decodeBase64Url(raw: string): string | null {
  try {
    const normalized = raw.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4 || 4)) % 4)
    if (typeof atob !== 'function') {
      return null
    }
    return decodeURIComponent(
      Array.from(atob(padded), (c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`).join(''),
    )
  } catch {
    return null
  }
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null
    }
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

function fromZod<T>(
  schema: z.ZodType<T>,
  row: Record<string, unknown>,
): { ok: true; value: T } | { ok: false } {
  const result = schema.safeParse(row)
  if (!result.success) {
    return { ok: false }
  }
  return { ok: true, value: result.data }
}

export function parseOnboardingQr(payload: string): OnboardingQrParseResult {
  const trimmed = payload.trim()
  if (!trimmed) {
    return { ok: false, code: 'EMPTY' }
  }
  if (trimmed.length > MAX_QR_LENGTH) {
    return { ok: false, code: 'TOO_LARGE' }
  }
  if (!trimmed.startsWith('OPENGATE:')) {
    return { ok: false, code: 'UNKNOWN' }
  }
  if (trimmed.startsWith('OPENGATE:SOCIETY:v2:')) {
    return { ok: false, code: 'UNKNOWN_VERSION' }
  }
  const matchPrefix = (
    prefix: string,
  ): { b64: string } | null => {
    if (!trimmed.startsWith(prefix)) {
      return null
    }
    const b64 = trimmed.slice(prefix.length)
    if (!b64) {
      return { b64: '' }
    }
    return { b64 }
  }

  const society = matchPrefix(PREFIX.SOCIETY)
  if (society) {
    const jsonText = decodeBase64Url(society.b64)
    if (!jsonText) {
      return { ok: false, code: 'INVALID_BASE64' }
    }
    const row = parseJsonObject(jsonText)
    if (!row) {
      return { ok: false, code: 'INVALID_JSON' }
    }
    const parsed = fromZod(societyPayloadSchema, row)
    if (!parsed.ok) {
      return { ok: false, code: 'VALIDATION' }
    }
    return { ok: true, value: { kind: 'SOCIETY', ...parsed.value } }
  }

  const activate = matchPrefix(PREFIX.ACTIVATE)
  if (activate) {
    const jsonText = decodeBase64Url(activate.b64)
    if (!jsonText) {
      return { ok: false, code: 'INVALID_BASE64' }
    }
    const row = parseJsonObject(jsonText)
    if (!row) {
      return { ok: false, code: 'INVALID_JSON' }
    }
    const parsed = fromZod(flatPayloadSchema, row)
    if (!parsed.ok) {
      return { ok: false, code: 'VALIDATION' }
    }
    return { ok: true, value: { kind: 'ACTIVATE', ...parsed.value } }
  }

  const family = matchPrefix(PREFIX.FAMILY)
  if (family) {
    const jsonText = decodeBase64Url(family.b64)
    if (!jsonText) {
      return { ok: false, code: 'INVALID_BASE64' }
    }
    const row = parseJsonObject(jsonText)
    if (!row) {
      return { ok: false, code: 'INVALID_JSON' }
    }
    const parsed = fromZod(flatPayloadSchema, row)
    if (!parsed.ok) {
      return { ok: false, code: 'VALIDATION' }
    }
    return { ok: true, value: { kind: 'FAMILY', ...parsed.value } }
  }

  const guard = matchPrefix(PREFIX.GUARD)
  if (guard) {
    const jsonText = decodeBase64Url(guard.b64)
    if (!jsonText) {
      return { ok: false, code: 'INVALID_BASE64' }
    }
    const row = parseJsonObject(jsonText)
    if (!row) {
      return { ok: false, code: 'INVALID_JSON' }
    }
    const parsed = fromZod(guardPayloadSchema, row)
    if (!parsed.ok) {
      return { ok: false, code: 'VALIDATION' }
    }
    return { ok: true, value: { kind: 'GUARD', ...parsed.value } }
  }

  return { ok: false, code: 'UNKNOWN' }
}

export function splitFlatLabel(flatLabel: string): { wing: string; flatNumber: string } | null {
  const dash = flatLabel.indexOf('-')
  if (dash <= 0 || dash === flatLabel.length - 1) {
    return null
  }
  return {
    wing: flatLabel.slice(0, dash),
    flatNumber: flatLabel.slice(dash + 1),
  }
}