import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useServices } from '@/providers/ServicesProvider'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { parseOnboardingQr } from '@/core/onboarding/onboardingQrParser'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { Badge } from '@/design-system/primitives/Badge'
import { LoginGateGraphic } from '@/features/auth/LoginGateGraphic'
import { LanguagePill } from '@/features/auth/LanguagePill'
import { QrScannerModal } from '@/features/auth/QrScannerModal'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { isOfficeRole } from '@/core/domain/roles'

export function LoginScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { auth, onboarding, sessionStore } = useServices()
  const params = useLocalSearchParams<{
    guardDisplayName?: string
    loginIdentifierHint?: string
  }>()
  const [societyName, setSocietyName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [secret, setSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [submitReset, setSubmitReset] = useState(0)

  useEffect(() => {
    void sessionStore.loadSocietyConfig().then((config) => {
      if (config) {
        setSocietyName(config.societyName)
      }
    })
  }, [sessionStore])

  useEffect(() => {
    if (typeof params.loginIdentifierHint === 'string') {
      setIdentifier(params.loginIdentifierHint)
    }
  }, [params.loginIdentifierHint])

  const routeAfterAuth = () => {
    const user = auth.getSessionUser()
    if (!user) {
      return
    }
    if (isOfficeRole(user.role)) {
      router.replace('/')
      return
    }
    if (user.role === 'GUARD') {
      router.replace('/(guard)')
      return
    }
    router.replace('/(resident)')
  }

  const submit = async () => {
    setLoading(true)
    setError(null)
    try {
      await auth.login({ identifier: identifier.trim(), secret })
      routeAfterAuth()
    } catch (err) {
      const message = err instanceof ApiRequestError ? err.message : t('auth.error')
      setError(message)
      setSubmitReset((key) => key + 1)
    } finally {
      setLoading(false)
    }
  }

  const onGuardQr = async (payload: string) => {
    const parsed = parseOnboardingQr(payload)
    if (!parsed.ok || parsed.value.kind !== 'GUARD') {
      setError(t('mobile.bind.invalidQr'))
      return
    }
    try {
      const redeemed = await onboarding.redeemGuardProvisionToken(parsed.value.t)
      setIdentifier(redeemed.loginIdentifierHint)
      setError(null)
    } catch {
      setError(t('mobile.errors.generic'))
    }
  }

  return (
    <ScreenShell title={t('mobile.login.title')} headerAction={<LanguagePill />}>
      <LoginGateGraphic />
      {societyName ? <Badge tone="neutral" label={societyName} /> : null}
      {typeof params.guardDisplayName === 'string' ? (
        <Text style={[styles.banner, { color: tokens.textPrimary, fontFamily: fontFamilies.medium }]}>
          {t('mobile.login.guardBanner', { name: params.guardDisplayName })}
        </Text>
      ) : null}
      {error ? (
        <Text style={[styles.error, { color: tokens.danger, fontFamily: fontFamilies.medium }]}>{error}</Text>
      ) : null}
      <PillInput
        accessibilityLabel={t('auth.identifier')}
        placeholder={t('auth.identifier')}
        value={identifier}
        onChangeText={setIdentifier}
      />
      <PillInput
        accessibilityLabel={t('auth.secret')}
        placeholder={t('auth.secret')}
        value={secret}
        onChangeText={setSecret}
        secureTextEntry={!showSecret}
        trailing={
          <Pressable
            accessibilityRole="button"
            hitSlop={tokens.spaceControlGap}
            onPress={() => setShowSecret((prev) => !prev)}
            style={{
              minHeight: tokens.touchTarget,
              justifyContent: 'center',
              alignItems: 'center',
              paddingLeft: tokens.spaceChipGap,
            }}
          >
            <Text style={{ color: tokens.accent, fontFamily: fontFamilies.semiBold }}>
              {showSecret ? t('mobile.login.hideSecret') : t('mobile.login.showSecret')}
            </Text>
          </Pressable>
        }
      />
      <SlideToSubmitButton
        label={t('auth.submit')}
        loading={loading}
        requireSlide={false}
        resetKey={submitReset}
        onTrigger={() => void submit()}
      />
      <View style={styles.secondary}>
        <TactileButton
          label={t('mobile.login.switchSociety')}
          variant="ghost"
          onPress={() => router.replace('/bind-society')}
        />
        <TactileButton label={t('mobile.login.activateFlat')} variant="ghost" onPress={() => router.push('/activate')} />
        <TactileButton label={t('mobile.login.guardQr')} variant="ghost" onPress={() => setQrOpen(true)} />
      </View>
      <QrScannerModal open={qrOpen} onClose={() => setQrOpen(false)} onScan={onGuardQr} />
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  banner: { fontSize: 13, lineHeight: 18 },
  error: { fontSize: 13 },
  secondary: { gap: 4, marginTop: 8 },
})