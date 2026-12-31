import { useState } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ScanLine } from 'lucide-react-native'
import { useServices } from '@/providers/ServicesProvider'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { parseOnboardingQr } from '@/core/onboarding/onboardingQrParser'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { PillInput } from '@/design-system/primitives/PillInput'
import { QrScannerSheet } from '@/features/onboarding/QrScannerSheet'
import {
  activationParamsFromFlatQr,
  persistSocietyBinding,
} from '@/features/onboarding/bindSocietyFlow'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

export function BindSocietyScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { sessionStore, onboarding } = useServices()
  const [serverUrl, setServerUrl] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const bindBase = async (baseUrl: string, fallbackName: string) => {
    setBusy(true)
    setError(null)
    try {
      await persistSocietyBinding(sessionStore, onboarding, baseUrl, fallbackName)
      router.replace('/login')
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'NO_SOCIETY') {
        setError(t('mobile.bind.verifyFailed'))
      } else if (err instanceof Error && err.message.includes('not ready')) {
        setError(t('mobile.bind.societyNotReady'))
      } else {
        setError(t('mobile.bind.verifyFailed'))
      }
    } finally {
      setBusy(false)
    }
  }

  const onScan = async (payload: string) => {
    const parsed = parseOnboardingQr(payload)
    if (!parsed.ok) {
      setError(t('mobile.bind.invalidQr'))
      return
    }
    const value = parsed.value
    setBusy(true)
    setError(null)
    try {
      if (value.kind === 'SOCIETY') {
        await persistSocietyBinding(sessionStore, onboarding, value.u, value.n)
        router.replace('/login')
        return
      }
      await persistSocietyBinding(sessionStore, onboarding, value.u, value.c)
      if (value.kind === 'GUARD') {
        const redeemed = await onboarding.redeemGuardProvisionToken(value.t)
        router.replace({
          pathname: '/login',
          params: {
            guardDisplayName: redeemed.guardDisplayName,
            loginIdentifierHint: redeemed.loginIdentifierHint,
          },
        })
        return
      }
      const params = activationParamsFromFlatQr(value)
      if (!params) {
        setError(t('mobile.bind.invalidQr'))
        return
      }
      router.replace({ pathname: '/activate', params })
    } catch {
      setError(t('mobile.bind.verifyFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScreenShell
      title={t('mobile.bind.title')}
      sheets={<QrScannerSheet open={sheetOpen} onClose={() => setSheetOpen(false)} onScan={onScan} />}
    >
      <Text style={[styles.subtitle, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
        {t('mobile.bind.subtitle')}
      </Text>
      {error ? (
        <Text style={[styles.error, { color: tokens.danger, fontFamily: fontFamilies.medium }]}>{error}</Text>
      ) : null}
      <TactileButton
        label={t('mobile.bind.scanCta')}
        icon={<ScanLine color={tokens.textOnAccent} size={18} />}
        loading={busy}
        onPress={() => setSheetOpen(true)}
      />
      <PillInput
        accessibilityLabel={t('mobile.bind.serverLabel')}
        placeholder={t('mobile.bind.serverPlaceholder')}
        value={serverUrl}
        onChangeText={setServerUrl}
      />
      <TactileButton
        label={t('mobile.bind.verifyCta')}
        variant="ghost"
        loading={busy}
        onPress={() => void bindBase(serverUrl, 'Society')}
      />
      {__DEV__ ? (
        <Link href="/playground" asChild>
          <Pressable>
            <Text style={[styles.devLink, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
              {t('mobile.bind.devPlayground')}
            </Text>
          </Pressable>
        </Link>
      ) : null}
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 12 },
  error: { fontSize: 13, marginBottom: 8 },
  devLink: { fontSize: 13, marginTop: 16, textAlign: 'center' },
})