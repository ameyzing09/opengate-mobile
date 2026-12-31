import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { QuickEntryType } from '@/features/guard/useQuickEntrySheet'
import { BottomSheetPillInput } from '@/design-system/primitives/BottomSheetPillInput'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { PhotoPreviewRow } from '@/features/guard/PhotoPreviewRow'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  entryType: QuickEntryType
  visitorName: string
  onVisitorName: (v: string) => void
  vehicle: string
  onVehicle: (v: string) => void
  partners: readonly string[]
  partner: string
  onPartner: (v: string) => void
  photoUri?: string
  onCapturePhoto: () => void
  onRemovePhoto: () => void
}

export function QuickEntryTypePanel({
  entryType,
  visitorName,
  onVisitorName,
  vehicle,
  onVehicle,
  partners,
  partner,
  onPartner,
  photoUri,
  onCapturePhoto,
  onRemovePhoto,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const nameLabel =
    entryType === 'DAILY_HELP'
      ? t('gate.dailyHelpStaffName')
      : entryType === 'CHILD_EXIT'
        ? t('gate.childGuardianName')
        : t('gate.visitorName')

  return (
    <View style={styles.wrap}>
      {entryType === 'CHILD_EXIT' ? (
        <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {t('gate.childExitHelper')}
        </Text>
      ) : null}
      <BottomSheetPillInput
        accessibilityLabel={nameLabel}
        placeholder={nameLabel}
        value={visitorName}
        onChangeText={onVisitorName}
      />
      {entryType === 'DELIVERY' ? (
        <View style={styles.chips}>
          {partners.map((item) => (
            <TactileButton
              key={item}
              variant={partner === item ? 'primary' : 'ghost'}
              label={t(`delivery.${item}`)}
              onPress={() => onPartner(item)}
            />
          ))}
        </View>
      ) : null}
      <BottomSheetPillInput
        accessibilityLabel={t('gate.vehicle')}
        placeholder={t('gate.vehicle')}
        value={vehicle}
        onChangeText={onVehicle}
      />
      {entryType === 'VISITOR' || entryType === 'DELIVERY' ? (
        photoUri ? (
          <PhotoPreviewRow
            photoUri={photoUri}
            onCapturePhoto={onCapturePhoto}
            onRemovePhoto={onRemovePhoto}
          />
        ) : (
          <TactileButton label={t('gate.takePhoto')} onPress={onCapturePhoto} />
        )
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})