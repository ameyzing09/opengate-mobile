import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import type { GateEntry } from '@/core/api/gateSchemas'
import { formatFlatLabel } from '@/core/gate/formatFlatLabel'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { EntryTypeGrid } from '@/features/guard/EntryTypeGrid'
import { PhotoCaptureModal } from '@/features/guard/PhotoCaptureModal'
import { QuickEntryTypePanel } from '@/features/guard/QuickEntryTypePanel'
import { useQuickEntrySheet, type QuickEntryType } from '@/features/guard/useQuickEntrySheet'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

const ENTRY_TYPES: QuickEntryType[] = ['VISITOR', 'DELIVERY', 'DAILY_HELP', 'CHILD_EXIT']

type Props = {
  open: boolean
  onClose: () => void
  onLogged: (entry: GateEntry) => void
}

export function QuickEntrySheet({ open, onClose, onLogged }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const sheet = useQuickEntrySheet(open, (entry) => {
    onLogged(entry)
    onClose()
  })
  const [cameraOpen, setCameraOpen] = useState(false)

  return (
    <>
      <BottomSheet
        open={open && !cameraOpen}
        scrollable
        title={t('gate.quickEntryTitle')}
        onClose={() => {
          if (!cameraOpen) onClose()
        }}
        closeAccessibilityLabel={t('a11y.close')}
        footer={
          <TactileButton
            label={t('gate.submitEntry')}
            loading={sheet.loading}
            disabled={!sheet.canSubmit}
            onPress={() => void sheet.submit()}
          />
        }
      >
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
        </Stack>
      </BottomSheet>
      <PhotoCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptured={(uri) => sheet.setPhotoUri(uri)}
      />
    </>
  )
}

const styles = StyleSheet.create({
  wings: { gap: 8, paddingVertical: 4 },
  wingChip: { paddingHorizontal: 12, paddingVertical: 8 },
  flatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flatChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
})