import { useCallback, useRef } from 'react'
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  open: boolean
  onClose: () => void
  onScan: (payload: string) => void
}

export function PassQrScannerModal({ open, onClose, onScan }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const [permission, requestPermission] = useCameraPermissions()
  const lockedRef = useRef(false)

  const handleBarcode = useCallback(
    (raw: string) => {
      if (lockedRef.current) return
      lockedRef.current = true
      onScan(raw)
      onClose()
      setTimeout(() => {
        lockedRef.current = false
      }, 1200)
    },
    [onClose, onScan],
  )

  return (
    <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: tokens.bgCanvas, paddingTop: insets.top }]}>
        <Pressable
          onPress={onClose}
          style={[styles.close, { minHeight: tokens.touchTarget, minWidth: tokens.touchTarget }]}
          accessibilityLabel={t('a11y.close')}
        >
          <X color={tokens.textPrimary} size={24} />
        </Pressable>
        {permission?.granted === true ? (
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => handleBarcode(data)}
          />
        ) : (
          <View style={styles.permission}>
            <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
              {t('mobile.qr.permissionTitle')}
            </Text>
            <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
              {t('mobile.qr.permissionBody')}
            </Text>
            <Pressable
              onPress={() => {
                if (permission?.canAskAgain) void requestPermission()
                else void Linking.openSettings()
              }}
            >
              <Text style={{ color: tokens.accent, fontFamily: fontFamilies.semiBold }}>
                {t('mobile.qr.grant')}
              </Text>
            </Pressable>
          </View>
        )}
        <Text style={[styles.hint, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
          {t('mobile.qr.hint')}
        </Text>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16 },
  close: { alignSelf: 'flex-end', justifyContent: 'center', alignItems: 'center' },
  camera: { flex: 1, borderRadius: 24, overflow: 'hidden', marginTop: 8 },
  permission: { flex: 1, justifyContent: 'center', gap: 12 },
  hint: { textAlign: 'center', paddingVertical: 16 },
})