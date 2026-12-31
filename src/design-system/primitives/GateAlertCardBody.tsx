import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { GateEntry } from '@/core/api/gateSchemas'
import { Badge } from '@/design-system/primitives/Badge'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import {
  formatGateEntryTime,
  gateEntryFlatLabel,
  gateEntryVisual,
} from '@/features/resident/gateAlertPresentation'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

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
    <View style={styles.body}>
      <IconBadge icon={visual.icon} tone={visual.tone} size="md" />
      <View style={styles.col}>
        <Text style={[styles.name, { color: tokens.textPrimary, fontFamily: fontFamilies.bold }]}>
          {entry.visitorName ?? t(`entryType.${entry.entryType}`)}
        </Text>
        <View style={styles.pills}>
          <Badge label={t(`entryType.${entry.entryType}`)} tone={visual.urgent ? 'danger' : 'accent'} />
          {entry.deliveryPartner ? (
            <Badge label={t(`delivery.${entry.deliveryPartner}`)} tone="neutral" />
          ) : null}
          {entry.vehicleNumber ? (
            <Badge label={entry.vehicleNumber} tone="neutral" />
          ) : null}
          <Badge label={timeLabel} tone="neutral" />
          {flatLabel ? <Badge label={flatLabel} tone="neutral" /> : null}
        </View>
        {entry.note ? (
          <Text style={[styles.note, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
            {entry.note}
          </Text>
        ) : null}
        {entry.hasPhoto && onViewPhoto ? (
          <TactileButton variant="ghost" label={t('resident.viewPhoto')} onPress={onViewPhoto} />
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  col: { flex: 1, gap: 8 },
  name: { fontSize: 20, fontWeight: '700' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  note: { fontSize: 14 },
})