import { useCallback, useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { Stack } from '@/design-system/primitives/Stack'
import { useFocusEffect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ListOrdered, Plus, Shield, Wrench } from 'lucide-react-native'
import { useServices } from '@/providers/ServicesProvider'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { FloatingTabBar } from '@/design-system/primitives/FloatingTabBar'
import { OfflineBanner } from '@/design-system/primitives/OfflineBanner'
import { GuardFeedTab } from '@/features/guard/GuardFeedTab'
import { GuardOfflineQueueTab } from '@/features/guard/GuardOfflineQueueTab'
import { GuardToolsTab } from '@/features/guard/GuardToolsTab'

export function GuardConsoleScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { offlineStore, networkMonitor } = useServices()
  const [tab, setTab] = useState('feed')
  const [queuedCount, setQueuedCount] = useState(0)
  const [offline, setOffline] = useState(false)
  const [feedRefreshNonce, setFeedRefreshNonce] = useState(0)

  const refreshQueueCount = useCallback(() => {
    void offlineStore.countPending().then(setQueuedCount)
  }, [offlineStore])

  useEffect(() => {
    refreshQueueCount()
    const unsub = networkMonitor.subscribe((online) => setOffline(!online))
    return unsub
  }, [networkMonitor, refreshQueueCount])

  useFocusEffect(
    useCallback(() => {
      refreshQueueCount()
      setFeedRefreshNonce((n) => n + 1)
    }, [refreshQueueCount]),
  )

  const items = useMemo(
    () => [
      { id: 'feed', label: t('nav.feed'), icon: Shield },
      { id: 'queue', label: t('nav.queue'), icon: ListOrdered, badge: queuedCount },
      { id: 'tools', label: t('nav.tools'), icon: Wrench },
    ],
    [queuedCount, t],
  )

  return (
    <ScreenShell
      title={t('mobile.home.guardTitle')}
      showAccount
      footer={
        <FloatingTabBar
          items={items}
          activeId={tab}
          onSelect={setTab}
          fabIcon={Plus}
          fabLabel={t('nav.quickEntry')}
          onFab={() => router.push('/(guard)/quick-entry')}
        />
      }
    >
      <Stack gap="section">
        <OfflineBanner offline={offline} />
        <View>
          {tab === 'feed' ? <GuardFeedTab active={tab === 'feed'} refreshNonce={feedRefreshNonce} /> : null}
          {tab === 'queue' ? <GuardOfflineQueueTab active={tab === 'queue'} /> : null}
          {tab === 'tools' ? (
            <GuardToolsTab onPassVerified={() => setFeedRefreshNonce((n) => n + 1)} />
          ) : null}
        </View>
      </Stack>
    </ScreenShell>
  )
}
