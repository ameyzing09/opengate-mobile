import { useCallback, useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Bell, Home, ScanLine, Shield, Truck, User, Wallet } from 'lucide-react-native'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { FloatingTabBar } from '@/design-system/primitives/FloatingTabBar'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { OfflineBanner } from '@/design-system/primitives/OfflineBanner'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { ProgressRing } from '@/design-system/primitives/ProgressRing'
import { Badge } from '@/design-system/primitives/Badge'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import { PillInput } from '@/design-system/primitives/PillInput'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { PendingGateSpotlight } from '@/design-system/primitives/PendingGateSpotlight'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

const GATE_APPROVE_RESET_MS = 1500

export function PlaygroundScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const [tab, setTab] = useState('home')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [offline, setOffline] = useState(false)
  const [demo, setDemo] = useState<'components' | 'skeleton'>('components')
  const [query, setQuery] = useState('')
  const [progress, setProgress] = useState(0.62)
  const [gateSucceeded, setGateSucceeded] = useState(false)
  const [gateSlideResetKey, setGateSlideResetKey] = useState(0)

  useEffect(() => {
    if (!gateSucceeded) return
    const timer = setTimeout(() => {
      setGateSucceeded(false)
      setGateSlideResetKey((key) => key + 1)
    }, GATE_APPROVE_RESET_MS)
    return () => clearTimeout(timer)
  }, [gateSucceeded])

  const items = useMemo(
    () => [
      { id: 'home', label: t('nav.home'), icon: Home },
      { id: 'gate', label: t('nav.gate'), icon: Shield },
      { id: 'notices', label: t('nav.notices'), icon: Bell },
      { id: 'profile', label: t('nav.profile'), icon: User },
    ],
    [t],
  )

  const handleTabSelect = useCallback((id: string) => {
    setTab(id)
    if (id === 'profile') setAccountOpen(true)
  }, [])

  return (
    <ScreenShell
      title={t('playground.title')}
      showAccountControl
      accountSheetOpen={accountOpen}
      onAccountSheetOpenChange={setAccountOpen}
      accountUnsyncedCount={2}
      scroll
      sheets={
        <BottomSheet
          open={sheetOpen}
          title={t('playground.sheetTitle')}
          onClose={() => setSheetOpen(false)}
          closeAccessibilityLabel={t('a11y.close')}
          footer={
            <TactileButton
              label={t('mobile.playground.sheetDone')}
              onPress={() => setSheetOpen(false)}
            />
          }
        >
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
            {t('playground.sheetBody')}
          </Text>
        </BottomSheet>
      }
      footer={
        <FloatingTabBar
          items={items}
          activeId={tab}
          onSelect={handleTabSelect}
          fabIcon={ScanLine}
          fabLabel={t('nav.scan')}
          onFab={() => setSheetOpen(true)}
        />
      }
    >
      <OfflineBanner offline={offline} />
      <PendingGateSpotlight
        entries={[
          {
            id: 'demo',
            clientIdempotencyKey: 'demo',
            flatId: 'f1',
            wing: 'B',
            flatNumber: '1204',
            entryType: 'VISITOR',
            status: 'PENDING',
            visitorName: 'Riya Sharma',
            hasPhoto: false,
            isHighPriority: false,
            isOfflineCaptured: false,
            clientCapturedAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
        ]}
        index={0}
        onIndexChange={() => undefined}
        approveSucceeded={gateSucceeded}
        slideResetKey={gateSlideResetKey}
        onApprove={() => setGateSucceeded(true)}
        onDeny={() => undefined}
      />
      <TactileButton label={t('playground.openSheet')} onPress={() => setSheetOpen(true)} />
      <TactileButton
        variant="ghost"
        label={t('mobile.playground.openAccount')}
        onPress={() => setAccountOpen(true)}
      />
      <SegmentedControl
        options={[
          { value: 'components' as const, label: t('mobile.playground.componentsTab') },
          { value: 'skeleton' as const, label: t('mobile.playground.skeletonTab') },
        ]}
        value={demo}
        onChange={setDemo}
      />
      {demo === 'components' ? (
        <View style={styles.section}>
          <View style={styles.row}>
            <ProgressRing progress={progress} />
            <View style={styles.col}>
              <Text
                style={[
                  styles.muted,
                  { color: tokens.textMuted, fontFamily: fontFamilies.medium },
                  tabularNums,
                ]}
              >
                ₹ 12,480
              </Text>
              <TactileButton
                label={t('mobile.playground.bumpProgress')}
                variant="ghost"
                onPress={() => setProgress((p) => (p >= 1 ? 0.2 : p + 0.15))}
              />
            </View>
          </View>
          <View style={styles.chips}>
            <Badge label={t('helpdesk.status.OPEN')} tone="accent" />
            <Badge label={t('helpdesk.priority.LOW')} tone="warning" />
            <Badge label={t('helpdesk.status.CLOSED')} tone="success" />
          </View>
          <View style={styles.iconBadges}>
            <IconBadge icon={Shield} tone="teal" />
            <IconBadge icon={Truck} tone="peach" />
            <IconBadge icon={Bell} tone="sky" />
            <IconBadge icon={Wallet} tone="amber" />
            <IconBadge icon={User} tone="rose" />
          </View>
          <PillInput
            accessibilityLabel={t('mobile.playground.searchLabel')}
            icon={ScanLine}
            value={query}
            onChangeText={setQuery}
            placeholder={t('mobile.playground.searchPlaceholder')}
          />
        </View>
      ) : (
        <SkeletonList count={5} />
      )}
      <TactileButton
        variant="ghost"
        label={t('playground.toggleOffline')}
        onPress={() => setOffline((v) => !v)}
      />
      <Text style={[styles.muted, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
        {t('playground.activeTab', { tab })}
      </Text>
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  section: { gap: 16 },
  row: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  col: { flex: 1, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  iconBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  muted: { fontSize: 14 },
})