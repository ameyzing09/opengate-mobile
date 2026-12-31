import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { changeAppLocale } from '@/i18n'

const LANGS = [
  { value: 'en' as const, label: 'EN' },
  { value: 'mr' as const, label: 'मराठी' },
  { value: 'hi' as const, label: 'हिंदी' },
]

type Props = {
  open: boolean
  onClose: () => void
  unsyncedCount?: number
  onSignOut?: () => void
}

export function AccountSheet({ open, onClose, unsyncedCount = 0, onSignOut }: Props) {
  const { t, i18n } = useTranslation()
  const { tokens, mode, setMode } = useTheme()
  const lang = (['en', 'mr', 'hi'].includes(i18n.language) ? i18n.language : 'en') as
    | 'en'
    | 'mr'
    | 'hi'

  return (
    <BottomSheet
      open={open}
      scrollable={false}
      title={t('account.title')}
      onClose={onClose}
      closeAccessibilityLabel={t('a11y.close')}
      footer={
        onSignOut ? (
          <TactileButton label={t('account.signOut')} variant="ghost" onPress={onSignOut} />
        ) : undefined
      }
    >
      <Text style={[styles.section, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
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
      <Text style={[styles.section, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
        {t('account.language')}
      </Text>
      <SegmentedControl
        options={LANGS}
        value={lang}
        onChange={(code) => void changeAppLocale(code)}
      />
      {unsyncedCount > 0 ? (
        <View style={styles.banner}>
          <Badge tone="warning" label={t('account.offlineWarning', { count: unsyncedCount })} />
        </View>
      ) : null}
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  section: { fontSize: 12, marginTop: 4 },
  banner: { gap: 8, marginTop: 8 },
})