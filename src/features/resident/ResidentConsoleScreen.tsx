import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Bell, Home, Ticket, Users } from 'lucide-react-native'
import { NotificationFeedbackType, notificationAsync } from 'expo-haptics'
import { useServices } from '@/providers/ServicesProvider'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { FloatingTabBar } from '@/design-system/primitives/FloatingTabBar'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { ResidentHomeTab } from '@/features/resident/ResidentHomeTab'
import { ResidentPassesTab } from '@/features/resident/passes/ResidentPassesTab'
import { ResidentGateAlertsTab } from '@/features/resident/ResidentGateAlertsTab'
import { GateForegroundArrivalBanner } from '@/features/resident/GateForegroundArrivalBanner'
import { useResidentGateFeed } from '@/features/resident/useResidentGateFeed'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import type { GateEntry } from '@/core/api/gateSchemas'

export function ResidentConsoleScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { auth } = useServices()
  const [tab, setTab] = useState('home')
  const [accountOpen, setAccountOpen] = useState(false)
  const [bannerEntry, setBannerEntry] = useState<GateEntry | null>(null)
  const [sheenToken, setSheenToken] = useState(0)
  const [passesCreateOpen, setPassesCreateOpen] = useState(false)

  const onNewPendingEntry = useCallback((entry: GateEntry) => {
    setSheenToken((token) => token + 1)
    setBannerEntry(entry)
    void (async () => {
      if (entry.entryType === 'CHILD_EXIT') {
        await notificationAsync(NotificationFeedbackType.Warning)
        await new Promise((resolve) => setTimeout(resolve, 120))
        await notificationAsync(NotificationFeedbackType.Warning)
      } else {
        await notificationAsync(NotificationFeedbackType.Warning)
      }
    })()
  }, [])

  const {
    pendingEntries,
    recentDecidedEntries,
    entries,
    loading,
    error,
    refresh,
    decide,
  } = useResidentGateFeed({ onNewPendingEntry })

  const shellTitle = useMemo(() => {
    if (tab === 'alerts') return t('nav.alerts')
    if (tab === 'passes') return t('nav.passes')
    if (tab === 'community') return t('mobile.resident.communityTab')
    return t('nav.home')
  }, [tab, t])

  const items = useMemo(
    () => [
      { id: 'home', label: t('nav.home'), icon: Home },
      { id: 'alerts', label: t('nav.alerts'), icon: Bell, badge: pendingEntries.length },
      { id: 'passes', label: t('nav.passes'), icon: Ticket },
      { id: 'community', label: t('mobile.resident.communityTab'), icon: Users },
    ],
    [pendingEntries.length, t],
  )

  return (
    <View style={styles.root}>
      <ScreenShell
        title={shellTitle}
        showAccountControl
        accountSheetOpen={accountOpen}
        onAccountSheetOpenChange={setAccountOpen}
        onSignOut={() => void auth.logout().then(() => router.replace('/login'))}
        footer={<FloatingTabBar items={items} activeId={tab} onSelect={setTab} />}
      >
        {tab === 'home' ? (
          <ResidentHomeTab
            pendingEntries={pendingEntries}
            allEntries={entries}
            sheenToken={sheenToken}
            decide={decide}
            onViewAll={() => setTab('alerts')}
            onGuestPasses={() => setTab('passes')}
            onCommunity={() => setTab('community')}
            onAccountTheme={() => setAccountOpen(true)}
          />
        ) : null}
        {tab === 'alerts' ? (
          <ResidentGateAlertsTab
            pendingEntries={pendingEntries}
            recentDecidedEntries={recentDecidedEntries}
            loading={loading}
            error={error}
            refresh={refresh}
            decide={decide}
          />
        ) : null}
        {tab === 'passes' ? (
          <ResidentPassesTab
            active={tab === 'passes'}
            createOpen={passesCreateOpen}
            onCreateOpenChange={setPassesCreateOpen}
          />
        ) : null}
        {tab === 'community' ? (
          <SurfaceCard>
            <Text style={{ fontFamily: fontFamilies.regular, color: tokens.textMuted }}>
              {t('mobile.resident.sliceStub')}
            </Text>
          </SurfaceCard>
        ) : null}
      </ScreenShell>
      <GateForegroundArrivalBanner
        entry={bannerEntry}
        onDismiss={() => setBannerEntry(null)}
        onPress={() => {
          setTab('alerts')
          setBannerEntry(null)
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
})