import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  onSignOut: () => void
  signingOut?: boolean
}

export function OfficeRoleRedirectScreen({ onSignOut, signingOut }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <ScreenShell title={t('mobile.office.title')}>
      <View style={[styles.card, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }]}>
        <Text style={[styles.body, { color: tokens.textPrimary, fontFamily: fontFamilies.regular }]}>
          {t('mobile.office.body')}
        </Text>
        <TactileButton
          label={t('mobile.office.signOut')}
          loading={signingOut}
          variant="ghost"
          onPress={onSignOut}
        />
      </View>
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  card: { gap: 16, padding: 20, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  body: { fontSize: 15, lineHeight: 22 },
})