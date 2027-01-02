import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { MaintenanceBillStatus, MyFlatLedger } from '@/core/ledger/ledgerSchemas'
import { formatInrFromPaise } from '@/core/ledger/formatInrFromPaise'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { useServices } from '@/providers/ServicesProvider'

function billTone(status: MaintenanceBillStatus): BadgeTone {
  if (status === 'PAID') return 'success'
  if (status === 'PARTIAL') return 'warning'
  if (status === 'OVERDUE') return 'danger'
  return 'accent'
}

export function MyDuesPanel() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { ledger } = useServices()
  const [data, setData] = useState<MyFlatLedger | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setData(await ledger.getMyFlatLedger())
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [ledger])

  useEffect(() => {
    void refresh()
  }, [refresh])

  if (loading) return <SkeletonList count={4} />
  if (error) {
    return (
      <Stack gap="control">
        <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {error}
        </Text>
        <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
      </Stack>
    )
  }
  if (!data) return null

  const settled = data.outstandingPaise === 0

  return (
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true)
            void refresh().finally(() => setRefreshing(false))
          }}
        />
      }
    >
      <Stack gap="section">
        <SurfaceCard>
          <Stack gap="control">
            {settled ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.spaceControlGap }}>
                <AnimatedCheck strokeColor={tokens.success} />
                <Text style={[tabularNums, { color: tokens.success, fontFamily: fontFamilies.semiBold }]}>
                  {formatInrFromPaise(0)}
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  tabularNums,
                  {
                    color: data.outstandingPaise > 0 ? tokens.warning : tokens.danger,
                    fontFamily: fontFamilies.semiBold,
                    fontSize: 28,
                  },
                ]}
              >
                {formatInrFromPaise(data.outstandingPaise)}
              </Text>
            )}
            <Text style={{ color: tokens.textMuted }}>
              {settled ? t('accounts.duesClear') : t('accounts.outstandingLabel')}
            </Text>
            <Text style={[tabularNums, { color: tokens.textPrimary }]}>
              {t('mobile.accounts.totalBilled')}: {formatInrFromPaise(data.totalBilledPaise)}
            </Text>
            <Text style={[tabularNums, { color: tokens.textPrimary }]}>
              {t('mobile.accounts.totalPaid')}: {formatInrFromPaise(data.totalPaidPaise)}
            </Text>
          </Stack>
        </SurfaceCard>
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {t('accounts.billsTitle')}
        </Text>
        {data.bills.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('accounts.billsEmpty')}</Text>
        ) : (
          data.bills.map((bill) => (
            <SurfaceCard key={bill.id}>
              <Stack gap="chip">
                <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
                  {bill.billingPeriod}
                </Text>
                <Text style={[tabularNums, { color: tokens.textMuted }]}>
                  {t('accounts.dueOn', { date: bill.dueDate })}
                </Text>
                <Text style={[tabularNums, { color: tokens.textPrimary }]}>
                  {formatInrFromPaise(bill.amountPaise)} · {formatInrFromPaise(bill.paidPaise)}
                </Text>
                <Badge label={t(`accounts.billStatus.${bill.status}`)} tone={billTone(bill.status)} />
              </Stack>
            </SurfaceCard>
          ))
        )}
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {t('accounts.nocTitle')}
        </Text>
        {data.nocs.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('accounts.nocEmpty')}</Text>
        ) : (
          data.nocs.map((noc) => (
            <SurfaceCard key={noc.id}>
              <Stack gap="chip">
                <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
                  {noc.nocNumber}
                </Text>
                <Text style={{ color: tokens.textMuted }}>{noc.purpose}</Text>
                <Text style={[tabularNums, { color: tokens.textMuted }]}>
                  {t('accounts.nocIssued')} {noc.issuedAt.slice(0, 10)}
                </Text>
              </Stack>
            </SurfaceCard>
          ))
        )}
      </Stack>
    </ScrollView>
  )
}
