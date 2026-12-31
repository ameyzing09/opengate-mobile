import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { GateEntry } from '@/core/api/gateSchemas'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import {
  formatGateEntryTime,
  gateEntryFlatLabel,
  gateEntryVisual,
} from '@/features/resident/gateAlertPresentation'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  entry: GateEntry
  onViewPhoto?: () => void
}

function statusTone(status: GateEntry['status']): BadgeTone {
  if (status === 'APPROVED') return 'success'
  if (status === 'DENIED') return 'danger'
  if (status === 'LEAVE_AT_GATE') return 'warning'
  return 'neutral'
}

export function GateDecidedActivityCard({ entry, onViewPhoto }: Props) {
  const { t, i18n } = useTranslation()
  const { tokens } = useTheme()
  const visual = gateEntryVisual(entry.entryType)
  const flatLabel = gateEntryFlatLabel(entry)
  const when = entry.decidedAt ?? entry.createdAt
  const timeLabel = formatGateEntryTime(when, i18n.language)
  const statusKey =
    entry.status === 'QUEUED_OFFLINE' ? 'status.queuedOffline' : `entryStatus.${entry.status}`

  return (
    <SurfaceCard accessibilityRole="summary">
      <View style={styles.row}>
        <IconBadge icon={visual.icon} tone={visual.tone} size="sm" />
        <View style={styles.col}>
          <Text style={[styles.name, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
            {entry.visitorName ?? t(`entryType.${entry.entryType}`)}
          </Text>
          <View style={styles.pills}>
            <Badge label={t(`entryType.${entry.entryType}`)} tone="neutral" />
            {entry.deliveryPartner ? (
              <Badge label={t(`delivery.${entry.deliveryPartner}`)} tone="neutral" />
            ) : null}
            {entry.vehicleNumber ? (
              <Badge label={entry.vehicleNumber} tone="neutral" />
            ) : null}
            <Badge label={t(statusKey)} tone={statusTone(entry.status)} />
            <Text style={[styles.time, tabularNums, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
              {timeLabel}
            </Text>
            {flatLabel ? <Badge label={flatLabel} tone="neutral" /> : null}
          </View>
        </View>
      </View>
      {entry.hasPhoto && onViewPhoto ? (
        <TactileButton variant="ghost" label={t('resident.viewPhoto')} onPress={onViewPhoto} />
      ) : null}
    </SurfaceCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  col: { flex: 1, gap: 6 },
  name: { fontSize: 16 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  time: { fontSize: 12 },
})