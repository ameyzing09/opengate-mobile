import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { formatFlatLabel } from '@/core/gate/formatFlatLabel'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { EntryTypeGrid } from '@/features/guard/EntryTypeGrid'
import { PhotoCaptureModal } from '@/features/guard/PhotoCaptureModal'
import { QuickEntryTypePanel } from '@/features/guard/QuickEntryTypePanel'
import { useQuickEntry, type QuickEntryType } from '@/features/guard/useQuickEntry'
import { safeBack } from '@/features/shared/safeBack'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

const ENTRY_TYPES: QuickEntryType[] = ['VISITOR', 'DELIVERY', 'DAILY_HELP', 'CHILD_EXIT']

export function QuickEntryScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const sheet = useQuickEntry(() => {
    safeBack()
  })
  const [cameraOpen, setCameraOpen] = useState(false)

  return (
    <ScreenShell title={t('gate.quickEntry')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView keyboardShouldPersistTaps="handled">
          <Stack gap="control">
            <EntryTypeGrid value={sheet.entryType} onChange={sheet.setEntryType} />
            {sheet.error ? (
              <Text
                accessibilityRole="alert"
                style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}
              >
                {sheet.error}
              </Text>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wings}>
              <Pressable onPress={() => sheet.setWing(undefined)} style={styles.wingChip}>
                <Text style={{ fontFamily: fontFamilies.medium }}>{t('gate.allWings')}</Text>
              </Pressable>
              {sheet.wings.map((w) => (
                <Pressable key={w} onPress={() => sheet.setWing(w)} style={styles.wingChip}>
                  <Text style={{ fontFamily: fontFamilies.medium }}>{w}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.flatGrid}>
              {sheet.visibleFlats.map((item) => {
                const label = formatFlatLabel(item.wing, item.flatNumber)
                const selected = sheet.flat?.flatId === item.flatId
                return (
                  <Pressable
                    key={item.flatId}
                    onPress={() => sheet.setFlat(item)}
                    style={[
                      styles.flatChip,
                      {
                        borderColor: selected ? tokens.accent : tokens.borderSubtle,
                        minHeight: tokens.touchTarget,
                      },
                    ]}
                  >
                    <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold }]}>{label}</Text>
                  </Pressable>
                )
              })}
            </View>
            {ENTRY_TYPES.map((type) =>
              type === sheet.entryType ? (
                <QuickEntryTypePanel
                  key={type}
                  entryType={type}
                  visitorName={sheet.visitorName}
                  onVisitorName={sheet.setVisitorName}
                  vehicle={sheet.vehicle}
                  onVehicle={sheet.setVehicle}
                  partners={sheet.partners}
                  partner={sheet.partner}
                  onPartner={(v) => sheet.setPartner(v as typeof sheet.partner)}
                  photoUri={sheet.photoUri}
                  onCapturePhoto={() => setCameraOpen(true)}
                  onRemovePhoto={() => sheet.setPhotoUri(undefined)}
                />
              ) : null,
            )}
            <TactileButton
              label={t('gate.submitEntry')}
              loading={sheet.loading}
              disabled={!sheet.canSubmit}
              onPress={() => void sheet.submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
      <PhotoCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptured={(uri) => sheet.setPhotoUri(uri)}
      />
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  wings: { gap: 8, paddingVertical: 4 },
  wingChip: { paddingHorizontal: 12, paddingVertical: 8 },
  flatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flatChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
})
