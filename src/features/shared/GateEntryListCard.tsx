import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { GateEntry } from '@/core/api/gateSchemas'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = { entry: GateEntry }

function statusTone(
  status: GateEntry['status'],
): 'accent' | 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'PENDING' || status === 'QUEUED_OFFLINE') return 'accent'
  if (status === 'APPROVED') return 'success'
  if (status === 'DENIED') return 'danger'
  if (status === 'LEAVE_AT_GATE') return 'warning'
  return 'neutral'
}

export function GateEntryListCard({ entry }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const flat = [entry.wing, entry.flatNumber].filter(Boolean).join('-')
  const statusKey =
    entry.status === 'QUEUED_OFFLINE' ? 'status.queuedOffline' : `entryStatus.${entry.status}`

  return (
    <View style={[styles.card, { borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface }]}>
      <View style={styles.row}>
        <Badge label={t(statusKey)} tone={statusTone(entry.status)} />
        <Text style={[styles.time, { color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
          {new Date(entry.createdAt).toLocaleTimeString()}
        </Text>
      </View>
      <Text style={[styles.title, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
        {entry.visitorName ?? t(`entryType.${entry.entryType}`)}
      </Text>
      <Text style={[styles.meta, { color: tokens.textMuted, fontFamily: fontFamilies.regular }, tabularNums]}>
        {flat} · {t(`entryType.${entry.entryType}`)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontSize: 12 },
  title: { fontSize: 16 },
  meta: { fontSize: 13 },
})