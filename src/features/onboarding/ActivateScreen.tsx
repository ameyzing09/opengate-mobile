import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useServices } from '@/providers/ServicesProvider'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { parseOnboardingQr, splitFlatLabel } from '@/core/onboarding/onboardingQrParser'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { PillInput } from '@/design-system/primitives/PillInput'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { QrScannerSheet } from '@/features/onboarding/QrScannerSheet'
import { ActivatePendingView } from '@/features/onboarding/ActivatePendingView'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Flow = 'invite' | 'request'

export function ActivateScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { onboarding, sessionStore } = useServices()
  const params = useLocalSearchParams<{
    wing?: string
    flatNumber?: string
    code?: string
    mode?: string
  }>()
  const [flow, setFlow] = useState<Flow>('invite')
  const [mode, setMode] = useState<'FLAT_INVITE' | 'FAMILY_JOIN'>('FLAT_INVITE')
  const [wing, setWing] = useState('')
  const [flatNumber, setFlatNumber] = useState('')
  const [code, setCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [selfRegEnabled, setSelfRegEnabled] = useState(true)
  const [wings, setWings] = useState<{ wing: string; flatNumbers: string[] }[]>([])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)

  useEffect(() => {
    if (params.wing) setWing(String(params.wing))
    if (params.flatNumber) setFlatNumber(String(params.flatNumber))
    if (params.code) setCode(String(params.code))
    if (params.mode === 'FAMILY_JOIN') setMode('FAMILY_JOIN')
  }, [params])

  useEffect(() => {
    void sessionStore.loadSocietyConfig().then(async (config) => {
      if (!config) return
      setSelfRegEnabled(config.selfRegistrationEnabled)
      const structure = await onboarding.fetchPublicFlatsStructure(config.societyCode)
      setWings(structure)
    })
  }, [onboarding, sessionStore])

  const flatsForWing = useMemo(
    () => wings.find((row) => row.wing === wing)?.flatNumbers ?? [],
    [wing, wings],
  )

  const onScan = (payload: string) => {
    const parsed = parseOnboardingQr(payload)
    if (!parsed.ok || (parsed.value.kind !== 'ACTIVATE' && parsed.value.kind !== 'FAMILY')) {
      setError(t('mobile.bind.invalidQr'))
      return
    }
    const split = splitFlatLabel(parsed.value.f)
    if (!split) {
      setError(t('mobile.bind.invalidQr'))
      return
    }
    setWing(split.wing)
    setFlatNumber(split.flatNumber)
    setCode(parsed.value.k)
    setMode(parsed.value.kind === 'FAMILY' ? 'FAMILY_JOIN' : 'FLAT_INVITE')
    setError(null)
  }

  const submitInvite = async () => {
    if (!phone.trim() && !email.trim()) {
      setError(t('mobile.errors.contactRequired'))
      return
    }
    setLoading(true)
    setError(null)
    try {
      await onboarding.activate({
        mode,
        wing: wing.trim(),
        flatNumber: flatNumber.trim(),
        code: code.trim(),
        displayName: displayName.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        password,
      })
      router.replace('/(resident)')
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('mobile.errors.generic'))
    } finally {
      setLoading(false)
    }
  }

  const submitRequest = async () => {
    if (!selfRegEnabled) {
      setError(t('mobile.activate.selfRegDisabled'))
      return
    }
    if (!phone.trim() && !email.trim()) {
      setError(t('mobile.errors.contactRequired'))
      return
    }
    setLoading(true)
    setError(null)
    try {
      await onboarding.submitRegistrationRequest({
        wing: wing.trim(),
        flatNumber: flatNumber.trim(),
        displayName: displayName.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        password,
        residentType: 'OWNER',
      })
      setPending(true)
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('mobile.errors.generic'))
    } finally {
      setLoading(false)
    }
  }

  if (pending) {
    return <ActivatePendingView onBack={() => router.replace('/login')} />
  }

  return (
    <ScreenShell
      title={t('mobile.activate.title')}
      onBack={() => router.replace('/login')}
      sheets={<QrScannerSheet open={qrOpen} onClose={() => setQrOpen(false)} onScan={onScan} />}
    >
      <SegmentedControl
        options={[
          { value: 'invite' as const, label: t('mobile.activate.segmentInvite') },
          { value: 'request' as const, label: t('mobile.activate.segmentRequest') },
        ]}
        value={flow}
        onChange={setFlow}
      />
      {error ? (
        <Text style={[styles.error, { color: tokens.danger, fontFamily: fontFamilies.medium }]}>{error}</Text>
      ) : null}
      {flow === 'invite' ? (
        <>
          <SegmentedControl
            options={[
              { value: 'FLAT_INVITE' as const, label: t('mobile.activate.modeInvite') },
              { value: 'FAMILY_JOIN' as const, label: t('mobile.activate.modeFamily') },
            ]}
            value={mode}
            onChange={setMode}
          />
          <TactileButton label={t('mobile.activate.scanQr')} variant="ghost" onPress={() => setQrOpen(true)} />
          <PillInput accessibilityLabel={t('mobile.activate.wing')} placeholder={t('mobile.activate.wing')} value={wing} onChangeText={setWing} />
          <PillInput accessibilityLabel={t('mobile.activate.flat')} placeholder={t('mobile.activate.flat')} value={flatNumber} onChangeText={setFlatNumber} />
          <PillInput accessibilityLabel={t('mobile.activate.code')} placeholder={t('mobile.activate.code')} value={code} onChangeText={setCode} />
        </>
      ) : (
        <>
          <PillInput accessibilityLabel={t('mobile.activate.wing')} placeholder={t('mobile.activate.pickWing')} value={wing} onChangeText={setWing} />
          <PillInput accessibilityLabel={t('mobile.activate.flat')} placeholder={t('mobile.activate.pickFlat')} value={flatNumber} onChangeText={setFlatNumber} />
          {flatsForWing.length > 0 ? (
            <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
              {flatsForWing.slice(0, 6).join(', ')}
            </Text>
          ) : null}
        </>
      )}
      <PillInput accessibilityLabel={t('mobile.activate.displayName')} placeholder={t('mobile.activate.displayName')} value={displayName} onChangeText={setDisplayName} />
      <PillInput accessibilityLabel={t('mobile.activate.phone')} placeholder={t('mobile.activate.phone')} value={phone} onChangeText={setPhone} />
      <PillInput accessibilityLabel={t('mobile.activate.email')} placeholder={t('mobile.activate.email')} value={email} onChangeText={setEmail} />
      <PillInput accessibilityLabel={t('mobile.activate.password')} placeholder={t('mobile.activate.password')} value={password} onChangeText={setPassword} secureTextEntry />
      <TactileButton
        label={flow === 'invite' ? t('mobile.activate.submitInvite') : t('mobile.activate.submitRequest')}
        loading={loading}
        onPress={() => void (flow === 'invite' ? submitInvite() : submitRequest())}
      />
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  error: { fontSize: 13, marginVertical: 4 },
})