import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { GateEntry } from '@/core/api/gateSchemas'
import { Badge } from '@/design-system/primitives/Badge'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import {
  formatGateEntryTime,
  gateEntryFlatLabel,
  gateEntryVisual,
} from '@/features/resident/gateAlertPresentation'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { hapticLight } from '@/design-system/motion'

type Props = {
  entry: GateEntry
  onViewPhoto?: () => void
}

export function GateAlertCardBody({ entry, onViewPhoto }: Props) {
  const { t, i18n } = useTranslation()
  const { tokens } = useTheme()
  const visual = gateEntryVisual(entry.entryType)
  const flatLabel = gateEntryFlatLabel(entry)
  const timeLabel = formatGateEntryTime(entry.createdAt, i18n.language)

  return (
    <View
      style={[
        styles.body,
        {
          gap: tokens.spaceControlGap,
          marginBottom: tokens.spaceSectionGap,
        },
      ]}
    >
      <IconBadge icon={visual.icon} tone={visual.tone} size="md" />
      <View style={[styles.col, { minWidth: 0, flex: 1 }]}>
        <Text style={[styles.name, { color: tokens.textPrimary, fontFamily: fontFamilies.bold }]}>
          {entry.visitorName ?? t(`entryType.${entry.entryType}`)}
        </Text>
        <View
          style={[
            styles.pills,
            {
              gap: tokens.spaceChipGap,
              marginTop: tokens.spaceChipGap,
            },
          ]}
        >
          <Badge label={t(`entryType.${entry.entryType}`)} tone={visual.urgent ? 'danger' : 'accent'} />
          {entry.deliveryPartner ? (
            <Badge label={t(`delivery.${entry.deliveryPartner}`)} tone="neutral" />
          ) : null}
          {entry.vehicleNumber ? (
            <Badge label={entry.vehicleNumber} tone="neutral" />
          ) : null}
          <View
            style={[
              styles.timeBadge,
              { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
            ]}
          >
            <Text style={[styles.timeText, tabularNums, { color: tokens.textMuted }]}>{timeLabel}</Text>
          </View>
          {flatLabel ? <Badge label={flatLabel} tone="neutral" /> : null}
          {entry.hasPhoto && onViewPhoto ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('resident.viewPhoto')}
              onPress={() => {
                void hapticLight()
                onViewPhoto()
              }}
              style={[
                styles.photoPill,
                {
                  backgroundColor: `${tokens.accent}22`,
                  borderColor: `${tokens.accent}33`,
                },
              ]}
            >
              <Text style={[styles.photoPillText, { color: tokens.accent, fontFamily: fontFamilies.medium }]}>
                {t('resident.viewPhoto')}
              </Text>
            </Pressable>
          ) : null}
        </View>
        {entry.note ? (
          <Text
            style={[
              styles.note,
              { color: tokens.textMuted, fontFamily: fontFamilies.regular, marginTop: tokens.spaceChipGap },
            ]}
          >
            {entry.note}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { gap: 0 },
  name: { fontSize: 20, fontWeight: '700' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  timeBadge: {
    alignSelf: 'flex-start',
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  timeText: { fontFamily: fontFamilies.medium, fontSize: 12 },
  photoPill: {
    alignSelf: 'flex-start',
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  photoPillText: { fontSize: 12 },
  note: { fontSize: 14 },
})