import { Image, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = {
  photoUri: string
  onCapturePhoto: () => void
  onRemovePhoto: () => void
}

export function PhotoPreviewRow({ photoUri, onCapturePhoto, onRemovePhoto }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()

  return (
    <View style={{ gap: tokens.spaceChipGap }}>
      <Image
        testID="gate-photo-preview"
        accessibilityIgnoresInvertColors
        source={{ uri: photoUri }}
        resizeMode="cover"
        style={[
          styles.thumb,
          { borderRadius: tokens.radiusCard, borderColor: tokens.borderSubtle },
        ]}
      />
      <View style={[styles.actions, { gap: tokens.spaceChipGap }]}>
        <TactileButton label={t('gate.retakePhoto')} onPress={onCapturePhoto} />
        <TactileButton variant="ghost" label={t('gate.removePhoto')} onPress={onRemovePhoto} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  thumb: {
    width: '100%',
    height: 160,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
})