import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useServices } from '@/providers/ServicesProvider'
import type { UserRole } from '@/core/domain/roles'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  role: UserRole
  titleKey: 'mobile.home.residentTitle' | 'mobile.home.guardTitle'
}

export function RoleHomeScreen({ role: _role, titleKey }: Props) {
  const router = useRouter()
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { auth, sessionStore, push, offlineStore } = useServices()
  const [societyName, setSocietyName] = useState('')
  const [pushStatus, setPushStatus] = useState<'enabled' | 'denied' | 'unavailable'>('unavailable')
  const [accountOpen, setAccountOpen] = useState(false)
  const [unsynced, setUnsynced] = useState(0)
  const user = auth.getSessionUser()

  useEffect(() => {
    void sessionStore.loadSocietyConfig().then((config) => {
      if (config) setSocietyName(config.societyName)
    })
    void push.getPushPermissionSummary().then(setPushStatus)
    void offlineStore.countPending().then(setUnsynced)
  }, [offlineStore, push, sessionStore])

  const pushLabel =
    pushStatus === 'enabled'
      ? t('mobile.home.pushEnabled')
      : pushStatus === 'denied'
        ? t('mobile.home.pushDenied')
        : t('mobile.home.pushUnavailable')

  return (
    <ScreenShell
      title={t(titleKey)}
      showAccountControl
      accountSheetOpen={accountOpen}
      onAccountSheetOpenChange={setAccountOpen}
      accountUnsyncedCount={unsynced}
      onSignOut={() => {
        void auth.logout().then(() => {
          setAccountOpen(false)
          router.replace('/login')
        })
      }}
    >
      <View style={[styles.card, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }]}>
        <Text style={[styles.label, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
          {t('mobile.home.society')}
        </Text>
        <Text style={[styles.value, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
          {societyName}
        </Text>
        {user ? (
          <>
            <Text style={[styles.value, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
              {user.displayName}
            </Text>
            <Badge tone="accent" label={t(`account.role.${user.role}`)} />
          </>
        ) : null}
        <Badge tone={pushStatus === 'enabled' ? 'success' : 'neutral'} label={pushLabel} />
        <Text style={[styles.hint, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
          {t('mobile.home.sliceHint')}
        </Text>
      </View>
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 18, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  label: { fontSize: 12 },
  value: { fontSize: 17 },
  hint: { fontSize: 13, lineHeight: 18, marginTop: 4 },
})