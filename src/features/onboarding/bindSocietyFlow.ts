import type { SocietyConfig } from '@/core/domain/society'
import { normalizeBaseUrl } from '@/core/http/urlUtils'
import type { ParsedOnboardingQr } from '@/core/onboarding/onboardingQrParser'
import { splitFlatLabel } from '@/core/onboarding/onboardingQrParser'
import type { OnboardingService } from '@/core/onboarding/OnboardingService'
import type { SecureAuthSessionStore } from '@/core/adapters/SecureAuthSessionStore'

export async function persistSocietyBinding(
  sessionStore: SecureAuthSessionStore,
  onboarding: OnboardingService,
  baseUrl: string,
  fallbackName: string,
): Promise<SocietyConfig> {
  const normalized = normalizeBaseUrl(baseUrl)
  const info = await onboarding.fetchSocietyInfo(normalized)
  const config = onboarding.societyConfigFromInfo(normalized, info, fallbackName)
  await sessionStore.saveSocietyConfig(config)
  return config
}

export function activationParamsFromFlatQr(
  qr: Extract<ParsedOnboardingQr, { kind: 'ACTIVATE' | 'FAMILY' }>,
) {
  const split = splitFlatLabel(qr.f)
  if (!split) {
    return null
  }
  return {
    wing: split.wing,
    flatNumber: split.flatNumber,
    code: qr.k,
    mode: qr.kind === 'FAMILY' ? 'FAMILY_JOIN' : 'FLAT_INVITE',
  }
}