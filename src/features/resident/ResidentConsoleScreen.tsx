import { useMemo, useState } from 'react'
import { Text } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Bell, Home, Ticket, Users } from 'lucide-react-native'
import { useServices } from '@/providers/ServicesProvider'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { FloatingTabBar } from '@/design-system/primitives/FloatingTabBar'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { ResidentHomeTab } from '@/features/resident/ResidentHomeTab'
import { ResidentGateAlertsTab } from '@/features/resident/ResidentGateAlertsTab'
import { useResidentGateFeed } from '@/features/resident/useResidentGateFeed'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

export function ResidentConsoleScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { auth } = useServices()
  const [tab, setTab] = useState('home')
  const [accountOpen, setAccountOpen] = useState(false)
  const { pending } = useResidentGateFeed(tab === 'home' || tab === 'alerts')

  const items = useMemo(
    () => [
      { id: 'home', label: t('nav.home'), icon: Home },
      { id: 'alerts', label: t('nav.alerts'), icon: Bell, badge: pending.length },
      { id: 'passes', label: t('nav.passes'), icon: Ticket },
      { id: 'community', label: t('mobile.resident.communityTab'), icon: Users },
    ],
    [pending.length, t],
  )

  return (
    <ScreenShell
      title={t('mobile.home.residentTitle')}
      showAccountControl
      accountSheetOpen={accountOpen}
      onAccountSheetOpenChange={setAccountOpen}
      onSignOut={() => void auth.logout().then(() => router.replace('/login'))}
      footer={<FloatingTabBar items={items} activeId={tab} onSelect={setTab} />}
    >
      {tab === 'home' ? (
        <ResidentHomeTab active onViewAll={() => setTab('alerts')} />
      ) : null}
      {tab === 'alerts' ? <ResidentGateAlertsTab active /> : null}
      {tab === 'passes' || tab === 'community' ? (
        <SurfaceCard>
          <Text style={{ fontFamily: fontFamilies.regular, color: tokens.textMuted }}>
            {t('mobile.resident.sliceStub')}
          </Text>
        </SurfaceCard>
      ) : null}
    </ScreenShell>
  )
}