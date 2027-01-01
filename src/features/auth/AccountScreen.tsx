import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { changeAppLocale } from '@/i18n'
import { useServices } from '@/providers/ServicesProvider'
import { safeBack } from '@/features/shared/safeBack'

const LANGS = [
  { value: 'en' as const, label: 'EN' },
  { value: 'mr' as const, label: 'मराठी' },
  { value: 'hi' as const, label: 'हिंदी' },
]

export function AccountScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { mode, setMode } = useTheme()
  const { auth, offlineStore } = useServices()
  const user = auth.getSessionUser()
  const [unsyncedCount, setUnsyncedCount] = useState(0)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const lang = (['en', 'mr', 'hi'].includes(i18n.language) ? i18n.language : 'en') as
    | 'en'
    | 'mr'
    | 'hi'

  useEffect(() => {
    if (user?.role !== 'GUARD') {
      return
    }
    void offlineStore
      .countPending()
      .then(setUnsyncedCount)
      .catch(() => {
        setUnsyncedCount(0)
      })
  }, [offlineStore, user?.role])

  const signOut = async () => {
    setSignOutError(null)
    try {
      await auth.logout()
      if (router.canDismiss()) {
        router.dismissAll()
      }
      router.replace('/login')
    } catch {
      setSignOutError(t('mobile.errors.generic'))
    }
  }

  return (
    <ScreenShell title={t('account.title')} onBack={safeBack} showAccount={false}>
      <Stack gap="section">
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.medium, fontSize: 12 }}>
          {t('account.theme')}
        </Text>
        <SegmentedControl
          options={[
            { value: 'light' as const, label: t('account.themeLight') },
            { value: 'dark' as const, label: t('account.themeDark') },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.medium, fontSize: 12 }}>
          {t('account.language')}
        </Text>
        <SegmentedControl
          options={LANGS}
          value={lang}
          onChange={(code) => void changeAppLocale(code)}
        />
        {user?.role === 'GUARD' && unsyncedCount > 0 ? (
          <View>
            <Badge tone="warning" label={t('account.offlineWarning', { count: unsyncedCount })} />
          </View>
        ) : null}
        {signOutError ? (
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {signOutError}
          </Text>
        ) : null}
        <TactileButton label={t('account.signOut')} variant="ghost" onPress={() => void signOut()} />
      </Stack>
    </ScreenShell>
  )
}
