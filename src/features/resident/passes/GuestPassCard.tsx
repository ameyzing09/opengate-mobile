import { useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Svg } from 'react-native-svg'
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
import { GuestPassExportSvg } from '@/features/resident/passes/GuestPassExportSvg'
import { shareGuestPass } from '@/features/resident/passes/shareGuestPass'

type Props = {
  pass: GuestPass
  societyName: string
  flatLabel: string
  onRevoked: (pass: GuestPass) => void
  onOpenQr?: (pass: GuestPass) => void
}

function statusTone(status: GuestPass['status']): BadgeTone {
  if (status === 'ACTIVE') return 'success'
  if (status === 'USED') return 'neutral'
  if (status === 'EXPIRED') return 'warning'
  if (status === 'REVOKED') return 'danger'
  return 'accent'
}

export function GuestPassCard({ pass, societyName, flatLabel, onRevoked, onOpenQr }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { guestPasses } = useServices()
  const exportRef = useRef<Svg>(null)
  const [revoking, setRevoking] = useState(false)
  const [revokeError, setRevokeError] = useState<string | null>(null)
  const isActionable = pass.status === 'ACTIVE' || pass.status === 'UPCOMING'
  const windowLabel = `${new Date(pass.validFrom).toLocaleString()} – ${new Date(pass.validUntil).toLocaleString()}`

  const sharePass = async () => {
    if (!isActionable || !pass.otpCode) return
    const message = t('mobile.passes.shareBody', {
      guest: pass.guestName,
      society: societyName,
      flat: flatLabel,
      otp: pass.otpCode,
      window: windowLabel,
    })
    try {
      await shareGuestPass({
        passId: pass.id,
        title: t('passes.shareTitle'),
        message,
        dialogTitle: t('passes.shareTitle'),
        svgRef: exportRef.current,
      })
    } catch {
      setRevokeError(t('passes.shareFailed'))
    }
  }

  const openQr = () => {
    if (!isActionable) return
    onOpenQr?.(pass)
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
                {
                  color: isActionable ? tokens.textPrimary : tokens.textMuted,
                  fontFamily: fontFamilies.semiBold,
                  textDecorationLine: isActionable ? 'none' : 'line-through',
                },
              ]}
            >
              {pass.otpCode}
            </Text>
          ) : null}
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular, fontSize: 13 }}>
            {windowLabel}
          </Text>
        </View>
        {isActionable && pass.qrPayload ? (
          <OfflineQrCode
            value={pass.qrPayload}
            size={120}
            accessibilityLabel={t('passes.qrLabel')}
            onPress={openQr}
          />
        ) : null}
      </View>
      {isActionable ? (
        <View style={[styles.actions, { gap: tokens.spaceControlGap }]}>
          <TactileButton variant="ghost" label={t('passes.share')} onPress={() => void sharePass()} />
          <ConfirmTapButton
            label={t('passes.revoke')}
            confirmLabel={t('passes.revokeConfirm')}
            loading={revoking}
            onConfirm={() => void revoke()}
          />
        </View>
      ) : null}
      {isActionable && pass.qrPayload && pass.otpCode ? (
        <View style={styles.exportHidden} pointerEvents="none">
          <GuestPassExportSvg
            ref={exportRef}
            societyName={societyName}
            flatLabel={flatLabel}
            guestName={pass.guestName}
            otpCode={pass.otpCode}
            qrPayload={pass.qrPayload}
            validity={windowLabel}
          />
        </View>
      ) : null}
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
  exportHidden: { position: 'absolute', left: -400, top: 0, opacity: 0 },
})
