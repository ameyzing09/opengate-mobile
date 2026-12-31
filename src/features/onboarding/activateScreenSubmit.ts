import type { Href } from 'expo-router'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { AppServices } from '@/providers/createAppServices'

type InviteFields = {
  mode: 'FLAT_INVITE' | 'FAMILY_JOIN'
  wing: string
  flatNumber: string
  code: string
  displayName: string
  phone: string
  email: string
  password: string
}

type RequestFields = {
  wing: string
  flatNumber: string
  displayName: string
  phone: string
  email: string
  password: string
}

export async function submitActivateInvite(
  onboarding: AppServices['onboarding'],
  router: { replace: (href: Href) => void },
  fields: InviteFields,
  t: (key: string) => string,
): Promise<string | null> {
  if (!fields.phone.trim() && !fields.email.trim()) {
    return t('mobile.errors.contactRequired')
  }
  try {
    await onboarding.activate({
      mode: fields.mode,
      wing: fields.wing.trim(),
      flatNumber: fields.flatNumber.trim(),
      code: fields.code.trim(),
      displayName: fields.displayName.trim(),
      phone: fields.phone.trim() || undefined,
      email: fields.email.trim() || undefined,
      password: fields.password,
    })
    router.replace('/(resident)')
    return null
  } catch (err) {
    return err instanceof ApiRequestError ? err.message : t('mobile.errors.generic')
  }
}

export async function submitActivateRequest(
  onboarding: AppServices['onboarding'],
  fields: RequestFields,
  selfRegEnabled: boolean,
  t: (key: string) => string,
): Promise<{ error: string | null; pending: boolean }> {
  if (!selfRegEnabled) {
    return { error: t('mobile.activate.selfRegDisabled'), pending: false }
  }
  if (!fields.phone.trim() && !fields.email.trim()) {
    return { error: t('mobile.errors.contactRequired'), pending: false }
  }
  try {
    await onboarding.submitRegistrationRequest({
      wing: fields.wing.trim(),
      flatNumber: fields.flatNumber.trim(),
      displayName: fields.displayName.trim(),
      phone: fields.phone.trim() || undefined,
      email: fields.email.trim() || undefined,
      password: fields.password,
      residentType: 'OWNER',
    })
    return { error: null, pending: true }
  } catch (err) {
    const message = err instanceof ApiRequestError ? err.message : t('mobile.errors.generic')
    return { error: message, pending: false }
  }
}