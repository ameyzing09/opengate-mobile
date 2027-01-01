import { useCallback, useRef } from 'react'
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  open: boolean
  onClose: () => void
  onScan: (payload: string) => void
}

export function QrScannerModal({ open, onClose, onScan }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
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

  const denied = permission?.granted !== true

  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.root, { backgroundColor: tokens.bgCanvas }]}>
        {denied ? (
          <View style={[styles.permission, { paddingTop: insets.top + tokens.spaceSectionGap }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('a11y.close')}
              onPress={onClose}
              style={[styles.close, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
            >
              <X color={tokens.textPrimary} size={24} />
            </Pressable>
            <Text style={[styles.permissionTitle, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
              {t('mobile.qr.permissionTitle')}
            </Text>
            <Text style={[styles.permissionBody, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
              {t('mobile.qr.permissionBody')}
            </Text>
            <TactileButton
              label={t('mobile.qr.grant')}
              onPress={() => {
                if (permission?.canAskAgain) void requestPermission()
                else void Linking.openSettings()
              }}
            />
          </View>
        ) : (
          <>
            <CameraView
              style={styles.viewfinder}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => handleBarcode(data)}
            />
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              <View style={[styles.topBar, { paddingTop: insets.top + tokens.spaceChipGap }]}>
                <View
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { backgroundColor: tokens.textPrimary, opacity: 0.45 }]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('a11y.close')}
                  onPress={onClose}
                  style={[styles.close, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
                >
                  <X color={tokens.textOnAccent} size={28} />
                </Pressable>
              </View>
              <Text
                style={[
                  styles.hint,
                  {
                    color: tokens.textOnAccent,
                    fontFamily: fontFamilies.medium,
                    paddingBottom: insets.bottom + tokens.spaceSectionGap,
                  },
                ]}
              >
                {t('mobile.qr.hint')}
              </Text>
            </View>
          </>
        )}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  viewfinder: { flex: 1 },
  topBar: { paddingHorizontal: 16 },
  close: { alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  hint: { position: 'absolute', left: 16, right: 16, bottom: 0, textAlign: 'center', fontSize: 13 },
  permission: { flex: 1, paddingHorizontal: 24, gap: 12 },
  permissionTitle: { fontSize: 18 },
  permissionBody: { fontSize: 14, lineHeight: 20 },
})
