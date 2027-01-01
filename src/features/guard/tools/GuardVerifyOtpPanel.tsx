import { useEffect, useMemo, useState } from 'react'
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { formatFlatLabel } from '@/core/gate/formatFlatLabel'
import { parseGuestPassQr } from '@/core/passes/passSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { hapticWarning } from '@/design-system/motion'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { QrScannerModal } from '@/features/auth/QrScannerModal'
import { useServices } from '@/providers/ServicesProvider'

type Props = { onVerified: () => void }

export function GuardVerifyOtpPanel({ onVerified }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { guestPasses, flatDirectory } = useServices()
  const [flats, setFlats] = useState<Awaited<ReturnType<typeof flatDirectory.listCachedFlats>>>([])
  const [wing, setWing] = useState<string | undefined>()
  const [flatId, setFlatId] = useState<string | undefined>()
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verifiedName, setVerifiedName] = useState<string | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const shake = useSharedValue(0)

  useEffect(() => {
    void flatDirectory.refreshDirectory().then(setFlats)
  }, [flatDirectory])

  const wings = useMemo(() => [...new Set(flats.map((f) => f.wing))].sort(), [flats])
  const visibleFlats = useMemo(
    () => flats.filter((f) => !wing || f.wing === wing),
    [flats, wing],
  )

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }))

  const fail = async (message: string) => {
    await hapticWarning()
    shake.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    )
    setError(message)
    setVerifiedName(null)
  }

  const verify = async (nextFlatId: string, nextOtp: string) => {
    setLoading(true)
    setError(null)
    try {
      const entry = await guestPasses.verify({ flatId: nextFlatId, otpCode: nextOtp })
      setVerifiedName(entry.visitorName ?? t('gate.verified'))
      setOtp('')
      Keyboard.dismiss()
      onVerified()
    } catch (err) {
      await fail(getApiErrorMessage(err) || t('gate.invalidOtp'))
    } finally {
      setLoading(false)
    }
  }

  const onScan = (raw: string) => {
    const parsed = parseGuestPassQr(raw)
    if (!parsed.ok) {
      void fail(t('gate.invalidOtp'))
      return
    }
    setFlatId(parsed.flatId)
    setOtp(parsed.otpCode)
    void verify(parsed.flatId, parsed.otpCode)
  }

  return (
    <>
      <SurfaceCard>
        <View style={{ gap: tokens.spaceControlGap }}>
          <TactileButton label={t('mobile.guard.scanQr')} onPress={() => setScannerOpen(true)} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wings}>
            <Pressable onPress={() => setWing(undefined)}>
              <Text style={{ fontFamily: fontFamilies.medium }}>{t('gate.allWings')}</Text>
            </Pressable>
            {wings.map((w) => (
              <Pressable key={w} onPress={() => setWing(w)}>
                <Text style={{ fontFamily: fontFamilies.medium }}>{w}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.flatGrid}>
            {visibleFlats.map((item) => {
              const label = formatFlatLabel(item.wing, item.flatNumber)
              const selected = flatId === item.flatId
              return (
                <Pressable
                  key={item.flatId}
                  onPress={() => setFlatId(item.flatId)}
                  style={[styles.flatChip, { borderColor: selected ? tokens.accent : tokens.borderSubtle }]}
                >
                  <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold }]}>{label}</Text>
                </Pressable>
              )
            })}
          </View>
          <Animated.View style={shakeStyle}>
            <TextInput
              accessibilityLabel={t('gate.otp')}
              value={otp}
              onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder={t('gate.otp')}
              placeholderTextColor={tokens.textMuted}
              style={[
                styles.otp,
                otp.length > 0 ? tabularNums : null,
                {
                  color: tokens.textPrimary,
                  borderColor: tokens.borderSubtle,
                  fontFamily: fontFamilies.semiBold,
                  letterSpacing: otp.length > 0 ? 8 : 0,
                },
              ]}
            />
          </Animated.View>
          {error ? (
            <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
              {error}
            </Text>
          ) : null}
          <TactileButton
            label={t('gate.verify')}
            loading={loading}
            disabled={!flatId || otp.length !== 6}
            onPress={() => flatId && void verify(flatId, otp)}
          />
          {verifiedName ? (
            <View style={[styles.success, { backgroundColor: tokens.success }]}>
              <AnimatedCheck strokeColor={tokens.textOnAccent} />
              <Text style={{ color: tokens.textOnAccent, fontFamily: fontFamilies.semiBold }}>
                {t('gate.verified')} · {verifiedName}
              </Text>
            </View>
          ) : null}
        </View>
      </SurfaceCard>
      <QrScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} onScan={onScan} />
    </>
  )
}

const styles = StyleSheet.create({
  wings: { gap: 12, paddingVertical: 4 },
  flatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flatChip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  otp: { fontSize: 28, borderWidth: 1, borderRadius: 16, padding: 12, textAlign: 'center' },
  success: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16 },
})