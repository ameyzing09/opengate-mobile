import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, Text } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { Notice } from '@/core/notices/noticeSchemas'
import type { Poll } from '@/core/polls/pollSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { NoticeCard } from '@/features/resident/community/NoticeCard'
import { NoticeDetailModal } from '@/features/resident/community/NoticeDetailModal'
import { PollCard } from '@/features/resident/community/PollCard'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

type Section = 'circulars' | 'polls'

export function NoticesPollsScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { notices, polls } = useServices()
  const [section, setSection] = useState<Section>('circulars')
  const [noticeItems, setNoticeItems] = useState<Notice[]>([])
  const [pollItems, setPollItems] = useState<Poll[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reader, setReader] = useState<Notice | null>(null)
  const [pollConflict, setPollConflict] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [n, p] = await Promise.all([notices.list(), polls.list()])
      setNoticeItems(n)
      setPollItems(p)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [notices, polls])

  useFocusEffect(
    useCallback(() => {
      void refresh()
    }, [refresh]),
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const onNoticeRead = useCallback((id: string) => {
    setNoticeItems((prev) => prev.map((row) => (row.id === id ? { ...row, hasRead: true } : row)))
    setReader((current) => (current && current.id === id ? { ...current, hasRead: true } : current))
  }, [])

  return (
    <ScreenShell title={t('committee.nav.publish')} onBack={safeBack} scroll={false}>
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
          <SegmentedControl
            options={[
              { value: 'circulars', label: t('notices.circulars') },
              { value: 'polls', label: t('notices.polls') },
            ]}
            value={section}
            onChange={setSection}
          />
          {loading ? <SkeletonList count={4} /> : null}
          {error ? (
            <>
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
              <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
            </>
          ) : null}
          {!loading && !error && section === 'circulars' && noticeItems.length === 0 ? (
            <SurfaceCard>
              <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
                {t('notices.empty')}
              </Text>
            </SurfaceCard>
          ) : null}
          {!loading && !error && section === 'circulars'
            ? noticeItems.map((notice) => (
                <NoticeCard key={notice.id} notice={notice} onOpen={setReader} />
              ))
            : null}
          {!loading && !error && section === 'polls' && pollItems.length === 0 ? (
            <SurfaceCard>
              <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
                {t('notices.pollsEmpty')}
              </Text>
            </SurfaceCard>
          ) : null}
          {!loading && !error && section === 'polls'
            ? pollItems.map((poll) => (
                <PollCard
                  key={poll.id}
                  poll={poll}
                  conflictMessage={pollConflict}
                  onUpdated={(next) =>
                    setPollItems((prev) => prev.map((row) => (row.id === next.id ? next : row)))
                  }
                  onConflict={() => {
                    setPollConflict(t('notices.pollConflict'))
                    void refresh()
                  }}
                />
              ))
            : null}
        </Stack>
      </ScrollView>
      <NoticeDetailModal
        notice={reader}
        onClose={() => setReader(null)}
        onRead={onNoticeRead}
      />
    </ScreenShell>
  )
}
