import { useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import type { Svg } from 'react-native-svg'
import type { GuestPass } from '@/core/passes/passSchemas'
import { OfflineQrCode } from '@/design-system/primitives/OfflineQrCode'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { GuestPassExportSvg } from '@/features/resident/passes/GuestPassExportSvg'
import { shareGuestPass } from '@/features/resident/passes/shareGuestPass'

type Props = {
  open: boolean
  pass: GuestPass | null
  societyName: string
  flatLabel: string
  onClose: () => void
}

export function GuestPassQrModal({ open, pass, societyName, flatLabel, onClose }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const exportRef = useRef<Svg>(null)
  const [shareError, setShareError] = useState<string | null>(null)
  const qrSize = useMemo(
    () => Math.max(tokens.touchTarget * 4, width - tokens.spaceSectionGap * 4),
    [tokens.spaceSectionGap, tokens.touchTarget, width],
  )

  useEffect(() => {
    if (!open) setShareError(null)
    if (open && pass && pass.status !== 'ACTIVE' && pass.status !== 'UPCOMING') onClose()
  }, [open, onClose, pass])

  const isActionable = pass?.status === 'ACTIVE' || pass?.status === 'UPCOMING'
  const windowLabel = pass
    ? `${new Date(pass.validFrom).toLocaleString()} – ${new Date(pass.validUntil).toLocaleString()}`
    : ''
  const message = pass
    ? t('mobile.passes.shareBody', {
        guest: pass.guestName,
        society: societyName,
        flat: flatLabel,
        otp: pass.otpCode ?? '',
        window: windowLabel,
      })
    : ''

  const shareImage = async () => {
    if (!pass) return
    setShareError(null)
    try {
      await shareGuestPass({
        passId: pass.id,
        title: t('passes.shareTitle'),
        message,
        dialogTitle: t('passes.shareTitle'),
        svgRef: exportRef.current,
      })
    } catch {
      setShareError(t('passes.shareFailed'))
    }
  }

  const shareText = async () => {
    setShareError(null)
    try {
      await Share.share({ title: t('passes.shareTitle'), message })
    } catch {
      setShareError(t('passes.shareFailed'))
    }
  }

  return (
    <Modal
      visible={open && Boolean(pass) && isActionable}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.root, { backgroundColor: tokens.bgCanvas, paddingTop: insets.top }]}>
        <View style={[styles.header, { paddingHorizontal: tokens.spaceSectionGap }]}>
          <Text style={{ flex: 1, color: tokens.textPrimary, fontFamily: fontFamilies.semiBold, fontSize: 18 }}>
            {t('passes.qrSheetTitle')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.close')}
            onPress={onClose}
            style={[styles.close, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
          >
            <X color={tokens.textPrimary} size={24} />
          </Pressable>
        </View>
        {pass && isActionable ? (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: tokens.spaceSectionGap,
              paddingBottom: insets.bottom + tokens.spaceSectionGap,
            }}
          >
            <Stack gap="section">
              {pass.qrPayload ? (
                <View style={{ alignItems: 'center' }}>
                  <OfflineQrCode value={pass.qrPayload} size={qrSize} accessibilityLabel={t('passes.qrLabel')} />
                </View>
              ) : null}
              <Text style={{ fontFamily: fontFamilies.semiBold, color: tokens.textPrimary, fontSize: 20 }}>
                {pass.guestName}
              </Text>
              <Text style={{ fontFamily: fontFamilies.medium, color: tokens.textMuted }}>{flatLabel}</Text>
              {pass.otpCode ? (
                <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold, color: tokens.textPrimary, fontSize: 32 }]}>
                  {pass.otpCode}
                </Text>
              ) : null}
              <Text style={{ fontFamily: fontFamilies.regular, color: tokens.textMuted }}>{windowLabel}</Text>
              {shareError ? (
                <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                  {shareError}
                </Text>
              ) : null}
              <TactileButton label={t('passes.shareQr')} onPress={() => void shareImage()} />
              <TactileButton variant="ghost" label={t('passes.shareText')} onPress={() => void shareText()} />
              {pass.qrPayload && pass.otpCode ? (
                <View style={{ position: 'absolute', left: -400, opacity: 0 }} pointerEvents="none">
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
            </Stack>
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center' },
  close: { alignItems: 'center', justifyContent: 'center' },
})
