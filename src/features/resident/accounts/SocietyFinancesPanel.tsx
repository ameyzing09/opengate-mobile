import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Landmark } from 'lucide-react-native'
import type { LedgerSummary, SocietyExpense } from '@/core/ledger/ledgerSchemas'
import { formatInrFromPaise } from '@/core/ledger/formatInrFromPaise'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { Badge } from '@/design-system/primitives/Badge'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { ProgressRing } from '@/design-system/primitives/ProgressRing'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { AuthenticatedDocumentModal } from '@/features/resident/shared/AuthenticatedDocumentModal'
import { useServices } from '@/providers/ServicesProvider'

export function SocietyFinancesPanel() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { ledger } = useServices()
  const [summary, setSummary] = useState<LedgerSummary | null>(null)
  const [expenses, setExpenses] = useState<SocietyExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<SocietyExpense | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [nextSummary, rows] = await Promise.all([ledger.getSummary(), ledger.listExpenses()])
      setSummary(nextSummary)
      setExpenses(rows)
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

  const loadReceipt = useCallback(
    () => (receipt ? ledger.fetchReceiptUri(receipt.id) : Promise.reject(new Error('missing'))),
    [ledger, receipt],
  )
  const evictReceipt = useCallback(
    () => (receipt ? ledger.evictReceipt(receipt.id) : Promise.resolve()),
    [ledger, receipt],
  )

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

  const collected = summary?.totalCollectedPaise ?? 0
  const spent = summary?.totalExpensesPaise ?? 0
  const progress = collected > 0 ? Math.min(1, spent / collected) : 0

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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.spaceControlGap }}>
              <IconBadge icon={Landmark} tone="teal" />
              <ProgressRing progress={progress} />
            </View>
            <Text style={[tabularNums, { color: tokens.textPrimary }]}>
              {t('accounts.totalCollected')}: {formatInrFromPaise(collected)}
            </Text>
            <Text style={[tabularNums, { color: tokens.textPrimary }]}>
              {t('accounts.totalExpenses')}: {formatInrFromPaise(spent)}
            </Text>
            <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
              {t('accounts.netBalance')}: {formatInrFromPaise(summary?.netBalancePaise ?? 0)}
            </Text>
          </Stack>
        </SurfaceCard>
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {t('accounts.expensesTitle')}
        </Text>
        {expenses.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('accounts.expensesEmpty')}</Text>
        ) : (
          expenses.map((expense) => (
            <SurfaceCard key={expense.id}>
              <Stack gap="chip">
                <Badge label={t(`accounts.expenseCategory.${expense.category}`)} />
                <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>
                  {expense.vendorName}
                </Text>
                <Text style={[tabularNums, { color: tokens.textMuted }]}>{expense.expenseDate}</Text>
                <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
                  {formatInrFromPaise(expense.amountPaise)}
                </Text>
                <Text style={{ color: tokens.textMuted }}>
                  {t(`treasurer.paymentMode.${expense.paymentMode}`)}
                </Text>
                {expense.hasReceipt ? (
                  <TactileButton
                    variant="ghost"
                    label={t('accounts.viewReceipt')}
                    onPress={() => setReceipt(expense)}
                  />
                ) : null}
              </Stack>
            </SurfaceCard>
          ))
        )}
      </Stack>
      <AuthenticatedDocumentModal
        open={Boolean(receipt)}
        title={t('accounts.receiptTitle')}
        fileName={receipt?.title ?? t('accounts.receiptTitle')}
        mimeType="application/octet-stream"
        onClose={() => setReceipt(null)}
        load={loadReceipt}
        evict={evictReceipt}
      />
    </ScrollView>
  )
}
