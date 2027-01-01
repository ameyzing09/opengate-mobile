import { useCallback, useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { AttendanceRecord, DailyHelpRole } from '@/core/daily-help/dailyHelpSchemas'
import { isSameLocalDay } from '@/features/resident/gateEntryLocalDay'
import { Badge } from '@/design-system/primitives/Badge'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { SkeletonCard } from '@/design-system/primitives/Skeleton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

export function DailyHelpTodayCard() {
  const { t, i18n } = useTranslation()
  const { tokens } = useTheme()
  const { dailyHelp } = useServices()
  const [logs, setLogs] = useState<AttendanceRecord[]>([])
  const [roles, setRoles] = useState<Record<string, DailyHelpRole>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [flatLogs, staff] = await Promise.all([
        dailyHelp.listMyFlatLogs(),
        dailyHelp.list(),
      ])
      const roleMap: Record<string, DailyHelpRole> = {}
      staff.forEach((row) => {
        roleMap[row.id] = row.role
      })
      setRoles(roleMap)
      setLogs(flatLogs)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [dailyHelp])

  useEffect(() => {
    void load()
  }, [load])

  const todayRows = useMemo(
    () => logs.filter((row) => isSameLocalDay(row.recordedAt)),
    [logs],
  )

  if (loading) return <SkeletonCard />
  if (error) {
    return (
      <SurfaceCard>
        <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {error}
        </Text>
        <TactileButton label={t('ux.retry')} onPress={() => void load()} />
      </SurfaceCard>
    )
  }

  return (
    <SurfaceCard>
      <Text style={[styles.title, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
        {t('resident.dailyHelpToday')}
      </Text>
      {todayRows.length === 0 ? (
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
          {t('resident.dailyHelpEmpty')}
        </Text>
      ) : (
        <View style={{ gap: tokens.spaceControlGap }}>
          {todayRows.map((row) => {
            const role = roles[row.staffId] ?? 'OTHER'
            const time = new Date(row.recordedAt).toLocaleTimeString(i18n.language, {
              hour: '2-digit',
              minute: '2-digit',
            })
            const tone = row.direction === 'IN' ? 'success' : 'accent'
            return (
              <View key={row.id} style={[styles.row, { gap: tokens.spaceControlGap }]}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontFamily: fontFamilies.medium, color: tokens.textPrimary }}>
                    {row.fullName}
                  </Text>
                  <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
                    {t(`dailyHelp.role.${role}`)}
                  </Text>
                  <Text style={[tabularNums, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
                    {time}
                  </Text>
                </View>
                <Badge
                  label={row.direction === 'IN' ? t('resident.dailyHelpIn') : t('resident.dailyHelpOut')}
                  tone={tone}
                />
              </View>
            )
          })}
        </View>
      )}
    </SurfaceCard>
  )
}

const styles = StyleSheet.create({
  title: { fontSize: 16, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
})