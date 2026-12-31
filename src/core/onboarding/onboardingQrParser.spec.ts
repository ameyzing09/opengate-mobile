import { Buffer } from 'node:buffer'
import { parseOnboardingQr } from '@/core/onboarding/onboardingQrParser'

function encodeSegment(payload: Record<string, string>): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
}

const SOCIETY_PREFIX = 'OPENGATE:SOCIETY:v1:'
const ACTIVATE_PREFIX = 'OPENGATE:ACTIVATE:v1:'
const FAMILY_PREFIX = 'OPENGATE:FAMILY:v1:'
const GUARD_PREFIX = 'OPENGATE:GUARD:v1:'

describe('onboardingQrParser', () => {
  it('parses valid v1 society, activate, family, and guard payloads', () => {
    const society = parseOnboardingQr(
      `${SOCIETY_PREFIX}${encodeSegment({ u: 'https://s.example.com', c: 'SOCEX1', n: 'Sunset' })}`,
    )
    expect(society).toEqual({
      ok: true,
      value: { kind: 'SOCIETY', u: 'https://s.example.com', c: 'SOCEX1', n: 'Sunset' },
    })

    const activate = parseOnboardingQr(
      `${ACTIVATE_PREFIX}${encodeSegment({
        u: 'http://192.168.0.8:3000',
        c: 'SOCEX1',
        f: 'B-304',
        k: '12345678',
      })}`,
    )
    expect(activate.ok && activate.value.kind).toBe('ACTIVATE')

    const family = parseOnboardingQr(
      `${FAMILY_PREFIX}${encodeSegment({
        u: 'https://s.example.com',
        c: 'SOCEX1',
        f: 'A-101',
        k: '87654321',
      })}`,
    )
    expect(family.ok && family.value.kind).toBe('FAMILY')

    const guard = parseOnboardingQr(
      `${GUARD_PREFIX}${encodeSegment({ u: 'https://s.example.com', c: 'SOCEX1', t: 'guardtoken1' })}`,
    )
    expect(guard.ok && guard.value.kind).toBe('GUARD')
  })

  it('rejects malformed base64, truncated json, and validation failures', () => {
    expect(parseOnboardingQr(`${SOCIETY_PREFIX}%%%bad`)).toEqual({ ok: false, code: 'INVALID_BASE64' })
    const truncated = Buffer.from('{', 'utf8').toString('base64url')
    expect(parseOnboardingQr(`${SOCIETY_PREFIX}${truncated}`)).toEqual({ ok: false, code: 'INVALID_JSON' })
    expect(
      parseOnboardingQr(`${SOCIETY_PREFIX}${encodeSegment({ u: 'javascript:alert(1)', c: 'X', n: 'Y' })}`),
    ).toEqual({ ok: false, code: 'VALIDATION' })
  })

  it('rejects unknown version, non-opengate strings, oversize payloads, and missing fields', () => {
    expect(parseOnboardingQr('OPENGATE:SOCIETY:v2:abc')).toEqual({ ok: false, code: 'UNKNOWN_VERSION' })
    expect(parseOnboardingQr('OPENGATE:HELP:token')).toEqual({ ok: false, code: 'UNKNOWN' })
    expect(parseOnboardingQr('')).toEqual({ ok: false, code: 'EMPTY' })
    expect(parseOnboardingQr('x'.repeat(5000))).toEqual({ ok: false, code: 'TOO_LARGE' })
    expect(parseOnboardingQr(`${SOCIETY_PREFIX}${encodeSegment({ u: 'ftp://x', c: 'A', n: 'B' })}`)).toEqual({
      ok: false,
      code: 'VALIDATION',
    })
    expect(parseOnboardingQr(`${GUARD_PREFIX}${encodeSegment({ u: 'https://a', c: 'B' })}`)).toEqual({
      ok: false,
      code: 'VALIDATION',
    })
  })
})