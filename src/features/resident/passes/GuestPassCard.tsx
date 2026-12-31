import { Share, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import type { GuestPass } from '@/core/passes/passSchemas'
import { OfflineQrCode } from '@/design-system/primitives/OfflineQrCode'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

type Props = {
  pass: GuestPass
  societyName: string
  flatLabel: string
  onRevoked: (pass: GuestPass) => void
}

function statusTone(status: GuestPass['status']): BadgeTone {
  if (status === 'ACTIVE') return 'success'
  if (status === 'USED') return 'neutral'
  if (status === 'EXPIRED') return 'warning'
  if (status === 'REVOKED') return 'danger'
  return 'accent'
}

export function GuestPassCard({ pass, societyName, flatLabel, onRevoked }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { guestPasses } = useServices()
  const [revoking, setRevoking] = useState(false)
  const [revokeError, setRevokeError] = useState<string | null>(null)

  const sharePass = async () => {
    if (!pass.otpCode) return
    const window = `${new Date(pass.validFrom).toLocaleString()} – ${new Date(pass.validUntil).toLocaleString()}`
    const message = t('mobile.passes.shareBody', {
      guest: pass.guestName,
      society: societyName,
      flat: flatLabel,
      otp: pass.otpCode,
      window,
    })
    try {
      await Share.share({ title: t('passes.shareTitle'), message })
    } catch {
      /* user cancelled */
    }
  }

  const revoke = async () => {
    setRevoking(true)
    setRevokeError(null)
    try {
      const updated = await guestPasses.revoke(pass.id)
      onRevoked(updated)
    } catch (err) {
      setRevokeError(getApiErrorMessage(err) || t('passes.revokeFailed'))
    } finally {
      setRevoking(false)
    }
  }

  const canRevoke = pass.status === 'ACTIVE' || pass.status === 'UPCOMING'

  return (
    <SurfaceCard>
      <View style={[styles.row, { gap: tokens.spaceControlGap }]}>
        <View style={styles.meta}>
          <Text style={{ fontFamily: fontFamilies.semiBold, color: tokens.textPrimary, fontSize: 17 }}>
            {pass.guestName}
          </Text>
          <Badge label={t(`passes.status.${pass.status}`)} tone={statusTone(pass.status)} />
          {pass.otpCode ? (
            <Text
              style={[
                tabularNums,
                styles.otp,
                { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold },
              ]}
            >
              {pass.otpCode}
            </Text>
          ) : null}
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular, fontSize: 13 }}>
            {new Date(pass.validFrom).toLocaleString()} – {new Date(pass.validUntil).toLocaleString()}
          </Text>
        </View>
        {pass.qrPayload ? (
          <OfflineQrCode value={pass.qrPayload} size={120} accessibilityLabel={t('passes.qrLabel')} />
        ) : null}
      </View>
      <View style={[styles.actions, { gap: tokens.spaceControlGap }]}>
        <TactileButton variant="ghost" label={t('passes.share')} onPress={() => void sharePass()} />
        {canRevoke ? (
          <ConfirmTapButton
            label={t('passes.revoke')}
            confirmLabel={t('passes.revokeConfirm')}
            loading={revoking}
            onConfirm={() => void revoke()}
          />
        ) : null}
      </View>
      {revokeError ? (
        <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {revokeError}
        </Text>
      ) : null}
    </SurfaceCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  meta: { flex: 1, gap: 8 },
  otp: { fontSize: 28, letterSpacing: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
})