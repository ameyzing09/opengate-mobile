import { useCallback, useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useServices } from '@/providers/ServicesProvider'
import type { OfflineGateQueueRow } from '@/core/interfaces/IOfflineQueueStore'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

export function GuardOfflineQueueTab({ active }: { active: boolean }) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { offlineStore, gate } = useServices()
  const [rows, setRows] = useState<OfflineGateQueueRow[]>([])
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setRows(await offlineStore.listPending())
  }, [offlineStore])

  useEffect(() => {
    if (active) {
      void reload()
    }
  }, [active, reload])

  const syncNow = async () => {
    setSyncing(true)
    setError(null)
    try {
      await gate.flushOfflineQueue()
      await reload()
    } catch {
      setError(t('gate.syncFailed'))
    } finally {
      setSyncing(false)
    }
  }

  if (rows.length === 0) {
    return <Text style={{ color: tokens.textMuted }}>{t('gate.queueEmpty')}</Text>
  }

  return (
    <ScrollView contentContainerStyle={styles.list}>
      {error ? (
        <Text accessibilityRole="alert" style={{ color: tokens.danger }}>
          {error}
        </Text>
      ) : null}
      <TactileButton label={t('gate.flush')} loading={syncing} onPress={() => void syncNow()} />
      {rows.map((row) => {
        const payload = JSON.parse(row.payloadJson) as {
          flatNumber?: string
          entryType?: string
          visitorName?: string
        }
        return (
          <View key={row.id} style={[styles.card, { borderColor: tokens.borderSubtle }]}>
            <Badge tone="warning" label={t('status.queuedOffline')} />
            <Text style={[styles.line, { fontFamily: fontFamilies.semiBold }]}>
              {payload.visitorName ?? t(`entryType.${payload.entryType ?? 'VISITOR'}`)}
            </Text>
            <Text style={[styles.line, tabularNums, { color: tokens.textMuted }]}>
              {payload.flatNumber} · {t('gate.queueItem')}
            </Text>
            <Text style={[styles.line, tabularNums, { color: tokens.textMuted }]}>
              {t('mobile.guard.retries', { count: row.retryCount })}
            </Text>
            {row.lastError ? (
              <Text style={{ color: tokens.danger, fontFamily: fontFamilies.regular }}>{row.lastError}</Text>
            ) : null}
          </View>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  list: { gap: 12, paddingBottom: 24 },
  card: { padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, gap: 6 },
  line: { fontSize: 14 },
})