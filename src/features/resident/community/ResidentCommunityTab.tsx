import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, Text } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Building2, FileText, Home, Wrench } from 'lucide-react-native'
import { formatInrFromPaise } from '@/core/ledger/formatInrFromPaise'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { CommunityHubCard } from '@/features/resident/community/CommunityHubCard'
import { useServices } from '@/providers/ServicesProvider'

export function ResidentCommunityTab() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { notices, polls, helpdesk, directory, ledger } = useServices()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unread, setUnread] = useState(0)
  const [activePolls, setActivePolls] = useState(0)
  const [openTickets, setOpenTickets] = useState(0)
  const [memberCount, setMemberCount] = useState<number | null>(null)
  const [outstandingPaise, setOutstandingPaise] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [noticeRows, pollRows, tickets] = await Promise.all([
        notices.list(),
        polls.list(),
        helpdesk.listTickets(),
      ])
      setUnread(noticeRows.filter((row) => !row.hasRead).length)
      setActivePolls(pollRows.filter((row) => !row.isClosed).length)
      setOpenTickets(
        tickets.filter((row) => row.status === 'OPEN' || row.status === 'IN_PROGRESS').length,
      )
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    }
    const [flatResult, duesResult] = await Promise.allSettled([
      directory.getMyFlat(),
      ledger.getMyFlatLedger(),
    ])
    setMemberCount(flatResult.status === 'fulfilled' ? flatResult.value.members.length : null)
    setOutstandingPaise(
      duesResult.status === 'fulfilled' ? duesResult.value.outstandingPaise : null,
    )
    setLoading(false)
  }, [directory, helpdesk, ledger, notices, polls])

  useFocusEffect(
    useCallback(() => {
      void refresh()
    }, [refresh]),
  )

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

  const duesBadge =
    outstandingPaise === null
      ? undefined
      : outstandingPaise === 0
        ? t('mobile.community.duesSettled', { amount: formatInrFromPaise(0) })
        : t('mobile.community.duesDue', { amount: formatInrFromPaise(outstandingPaise) })

  return (
    <ScrollView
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
        <CommunityHubCard
          title={t('committee.nav.publish')}
          subtitle={t('mobile.community.noticesPollsSubtitle')}
          icon={FileText}
          tone="teal"
          badge={t('mobile.community.hubCounts', { unread, polls: activePolls })}
          onPress={() => router.push('/(resident)/notices-polls')}
        />
        <CommunityHubCard
          title={t('services.title')}
          subtitle={t('mobile.community.servicesSubtitle')}
          icon={Wrench}
          tone="peach"
          badge={t('mobile.community.openTickets', { count: openTickets })}
          onPress={() => router.push('/(resident)/services')}
        />
        <CommunityHubCard
          title={t('flatKyc.title')}
          subtitle={t('mobile.community.flatKycSubtitle')}
          icon={Home}
          tone="sky"
          badge={
            memberCount === null
              ? undefined
              : t('mobile.community.householdCount', { count: memberCount })
          }
          onPress={() => router.push('/(resident)/my-flat')}
        />
        <CommunityHubCard
          title={t('accounts.title')}
          subtitle={t('mobile.community.accountsSubtitle')}
          icon={Building2}
          tone="amber"
          badge={duesBadge}
          badgeTone={outstandingPaise && outstandingPaise > 0 ? 'warning' : 'success'}
          onPress={() => router.push('/(resident)/accounts-docs')}
        />
      </Stack>
    </ScrollView>
  )
}
