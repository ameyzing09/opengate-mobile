import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useState } from 'react'
import type { GateEntry } from '@/core/api/gateSchemas'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { StableTabPanels } from '@/design-system/primitives/StableTabPanels'
import { TactileButton } from '@/design-system/primitives/TactileButton'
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
  const [permission, requestPermission] = useCameraPermissions()
  const segmentOptions = ENTRY_TYPES.map((value) => ({
    value,
    label: t(`entryType.${value}`),
  }))

  const capture = async () => {
    if (!permission?.granted) {
      await requestPermission()
    }
    setCameraOpen(true)
  }

  return (
    <>
      <BottomSheet
        open={open && !cameraOpen}
        title={t('gate.quickEntryTitle')}
        onClose={onClose}
        closeAccessibilityLabel={t('a11y.close')}
        headerAppend={
          <SegmentedControl options={segmentOptions} value={sheet.entryType} onChange={sheet.setEntryType} />
        }
        footer={
          <TactileButton
            label={t('gate.submitEntry')}
            loading={sheet.loading}
            disabled={!sheet.canSubmit}
            onPress={() => void sheet.submit()}
          />
        }
      >
        {sheet.error ? (
          <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {t('mobile.errors.generic')}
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
          {sheet.visibleFlats.map((item) => (
            <Pressable
              key={item.flatId}
              onPress={() => sheet.setFlat(item)}
              style={[
                styles.flatChip,
                {
                  borderColor: sheet.flat?.flatId === item.flatId ? tokens.accent : tokens.borderSubtle,
                  minHeight: tokens.touchTarget,
                },
              ]}
            >
              <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold }]}>{item.flatNumber}</Text>
            </Pressable>
          ))}
        </View>
        <StableTabPanels
          activeId={sheet.entryType}
          panels={ENTRY_TYPES.map((type) => ({
            id: type,
            node: (
              <QuickEntryTypePanel
                entryType={type}
                visitorName={sheet.visitorName}
                onVisitorName={sheet.setVisitorName}
                vehicle={sheet.vehicle}
                onVehicle={sheet.setVehicle}
                partners={sheet.partners}
                partner={sheet.partner}
                onPartner={(v) => sheet.setPartner(v as typeof sheet.partner)}
                photoUri={sheet.photoUri}
                onCapturePhoto={() => void capture()}
                onRemovePhoto={() => sheet.setPhotoUri(undefined)}
              />
            ),
          }))}
        />
      </BottomSheet>
      <BottomSheet
        open={cameraOpen}
        title={t('gate.takePhoto')}
        onClose={() => setCameraOpen(false)}
        closeAccessibilityLabel={t('a11y.close')}
        footer={
          <TactileButton
            label={t('gate.takePhoto')}
            onPress={() => {
              setCameraOpen(false)
              sheet.setPhotoUri('file:///mock-capture.jpg')
            }}
          />
        }
      >
        {permission?.granted ? (
          <CameraView style={styles.camera} />
        ) : (
          <TactileButton label={t('mobile.qr.grant')} onPress={() => void requestPermission()} />
        )}
      </BottomSheet>
    </>
  )
}

const styles = StyleSheet.create({
  wings: { gap: 8, paddingVertical: 4 },
  wingChip: { paddingHorizontal: 12, paddingVertical: 8 },
  flatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flatChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  camera: { width: '100%', height: 240, borderRadius: 16 },
})