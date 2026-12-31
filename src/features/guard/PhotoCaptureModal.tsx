import { CameraView, useCameraPermissions } from 'expo-camera'
import { SwitchCamera, X } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { hapticMedium } from '@/design-system/motion'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Facing = 'back' | 'front'

type Props = {
  open: boolean
  onClose: () => void
  onCaptured: (uri: string) => void
}

export function PhotoCaptureModal({ open, onClose, onCaptured }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const [permission, requestPermission] = useCameraPermissions()
  const [facing, setFacing] = useState<Facing>('back')
  const [capturing, setCapturing] = useState(false)
  const cameraRef = useRef<CameraView>(null)

  const shutter = async () => {
    if (capturing || !cameraRef.current) return
    setCapturing(true)
    void hapticMedium()
    try {
      const shot = await cameraRef.current.takePictureAsync({ quality: 0.85 })
      if (shot?.uri) {
        onCaptured(shot.uri)
        onClose()
      }
    } finally {
      setCapturing(false)
    }
  }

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
          <View style={[styles.permission, { paddingTop: insets.top + 24 }]}>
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
            <TactileButton variant="ghost" label={t('a11y.close')} onPress={onClose} />
          </View>
        ) : (
          <>
            <CameraView ref={cameraRef} style={styles.viewfinder} facing={facing} />
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: tokens.textPrimary, opacity: 0.45 },
                  ]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('a11y.close')}
                  onPress={onClose}
                  style={[styles.iconBtn, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
                >
                  <X color={tokens.textOnAccent} size={28} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('gate.flipCamera')}
                  onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
                  style={[styles.iconBtn, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
                >
                  <SwitchCamera color={tokens.textOnAccent} size={26} />
                </Pressable>
              </View>
              <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 20 }]}>
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: tokens.textPrimary, opacity: 0.45 },
                  ]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('gate.takePhoto')}
                  disabled={capturing}
                  onPress={() => void shutter()}
                  style={[styles.shutterOuter, { borderColor: tokens.textOnAccent }]}
                >
                  <View style={[styles.shutterInner, { backgroundColor: tokens.textOnAccent }]} />
                </Pressable>
              </View>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingTop: 20,
    overflow: 'hidden',
  },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 56, height: 56, borderRadius: 28 },
  permission: { flex: 1, paddingHorizontal: 24, gap: 12 },
  permissionTitle: { fontSize: 18 },
  permissionBody: { fontSize: 14, lineHeight: 20 },
})