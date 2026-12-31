import { useCallback, useRef } from 'react'
import { Linking, StyleSheet, Text, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  open: boolean
  onClose: () => void
  onScan: (payload: string) => void
}

export function QrScannerSheet({ open, onClose, onScan }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const [permission, requestPermission] = useCameraPermissions()
  const lockedRef = useRef(false)

  const handleBarcode = useCallback(
    (raw: string) => {
      if (lockedRef.current) {
        return
      }
      lockedRef.current = true
      onScan(raw)
      onClose()
      setTimeout(() => {
        lockedRef.current = false
      }, 1200)
    },
    [onClose, onScan],
  )

  const body =
    permission?.granted === true ? (
      <View style={styles.cameraWrap}>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => handleBarcode(data)}
        />
        <Text style={[styles.hint, { color: tokens.textOnAccent, fontFamily: fontFamilies.medium }]}>
          {t('mobile.qr.hint')}
        </Text>
      </View>
    ) : (
      <View style={styles.permission}>
        <Text style={[styles.permissionTitle, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
          {t('mobile.qr.permissionTitle')}
        </Text>
        <Text style={[styles.permissionBody, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
          {t('mobile.qr.permissionBody')}
        </Text>
        <TactileButton
          label={t('mobile.qr.grant')}
          onPress={() => {
            if (permission?.canAskAgain) {
              void requestPermission()
            } else {
              void Linking.openSettings()
            }
          }}
        />
      </View>
    )

  return (
    <BottomSheet
      open={open}
      scrollable={false}
      title={t('mobile.qr.title')}
      onClose={onClose}
      closeAccessibilityLabel={t('a11y.close')}
    >
      {body}
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  cameraWrap: { gap: 12 },
  camera: { width: '100%', aspectRatio: 3 / 4, borderRadius: 20, overflow: 'hidden' },
  hint: { textAlign: 'center', fontSize: 13 },
  permission: { gap: 12, paddingVertical: 8 },
  permissionTitle: { fontSize: 18 },
  permissionBody: { fontSize: 14, lineHeight: 20 },
})