import { useCallback, useEffect, useMemo, useState } from 'react'
import { Keyboard, StyleSheet, Text, TextInput, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { AttendanceRecord, DailyHelpStaff } from '@/core/daily-help/dailyHelpSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { Badge } from '@/design-system/primitives/Badge'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { formatFlatLabel } from '@/core/gate/formatFlatLabel'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { QrScannerModal } from '@/features/auth/QrScannerModal'
import { useServices } from '@/providers/ServicesProvider'

export function GuardDailyHelpPanel() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { dailyHelp } = useServices()
  const [staff, setStaff] = useState<DailyHelpStaff[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [lastResult, setLastResult] = useState<AttendanceRecord | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)

  const refreshOnSite = useCallback(async () => {
    try {
      const rows = await dailyHelp.list()
      setStaff(rows)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [dailyHelp])

  useEffect(() => {
    void refreshOnSite()
  }, [refreshOnSite])

  const onSite = useMemo(() => staff.filter((row) => row.currentStatus === 'IN'), [staff])

  const staffFlats = useMemo(() => {
    const match = staff.find((row) => row.id === lastResult?.staffId)
    return match?.linkedFlats ?? []
  }, [lastResult?.staffId, staff])

  const submitToken = async (token: string) => {
    setSubmitting(true)
    setError(null)
    try {
      const result = await dailyHelp.checkInOut({ pinOrQrToken: token })
      setLastResult(result)
      setPin('')
      Keyboard.dismiss()
      await refreshOnSite()
    } catch (err) {
      setLastResult(null)
      setError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <SkeletonList count={3} />

  return (
    <>
      <SurfaceCard>
        <View style={{ gap: tokens.spaceControlGap }}>
          <TactileButton label={t('mobile.guard.scanQr')} onPress={() => setScannerOpen(true)} />
          <TextInput
            accessibilityLabel={t('dailyHelp.pinLabel')}
            value={pin}
            onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            secureTextEntry
            placeholder={t('dailyHelp.pinLabel')}
            placeholderTextColor={tokens.textMuted}
            style={[
              styles.pin,
              pin.length > 0 ? tabularNums : null,
              {
                borderColor: tokens.borderSubtle,
                color: tokens.textPrimary,
                fontFamily: fontFamilies.semiBold,
              },
            ]}
          />
          <TactileButton
            label={t('dailyHelp.checkInOut')}
            loading={submitting}
            disabled={pin.length !== 6 || submitting}
            onPress={() => void submitToken(pin)}
          />
          {error ? (
            <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
              {error}
            </Text>
          ) : null}
          {lastResult ? (
            <View
              style={[
                styles.result,
                { backgroundColor: lastResult.direction === 'IN' ? tokens.success : tokens.accent },
              ]}
            >
              <AnimatedCheck strokeColor={tokens.textOnAccent} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: tokens.textOnAccent, fontFamily: fontFamilies.semiBold }}>
                  {lastResult.direction === 'IN' ? t('dailyHelp.checkedIn') : t('dailyHelp.checkedOut')}
                </Text>
                <Text style={{ color: tokens.textOnAccent, fontFamily: fontFamilies.medium }}>
                  {lastResult.fullName}
                </Text>
                {staffFlats.map((flat) => (
                  <Text
                    key={flat.flatId}
                    style={[tabularNums, { color: tokens.textOnAccent, fontFamily: fontFamilies.regular }]}
                  >
                    {formatFlatLabel(flat.wing, flat.flatNumber)}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </SurfaceCard>
      <SurfaceCard>
        <Text style={{ fontFamily: fontFamilies.semiBold, color: tokens.textPrimary, marginBottom: 4 }}>
          {t('dailyHelp.onSiteTitle')}
        </Text>
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular, marginBottom: 8 }}>
          {t('mobile.dailyHelpCheckoutHint')}
        </Text>
        {onSite.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('dailyHelp.onSiteEmpty')}</Text>
        ) : (
          onSite.map((row) => (
            <View key={row.id} style={[styles.row, { gap: tokens.spaceControlGap }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fontFamilies.medium }}>{row.fullName}</Text>
                <Text style={{ color: tokens.textMuted }}>{t(`dailyHelp.role.${row.role}`)}</Text>
              </View>
              <Badge label={t('dailyHelp.checkedIn')} tone="success" />
            </View>
          ))
        )}
      </SurfaceCard>
      <QrScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} onScan={(raw) => void submitToken(raw)} />
    </>
  )
}

const styles = StyleSheet.create({
  pin: { fontSize: 24, borderWidth: 1, borderRadius: 16, padding: 12, textAlign: 'center' },
  result: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 16, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
})