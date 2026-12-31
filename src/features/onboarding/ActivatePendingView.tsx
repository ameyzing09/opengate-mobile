import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = { onBack: () => void }

export function ActivatePendingView({ onBack }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <ScreenShell title={t('mobile.activate.title')} onBack={onBack}>
      <View style={styles.pending}>
        <AnimatedCheck size={72} />
        <Text style={[styles.pendingTitle, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
          {t('mobile.activate.pendingTitle')}
        </Text>
        <Text style={[styles.pendingBody, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
          {t('mobile.activate.pendingBody')}
        </Text>
      </View>
    </ScreenShell>
  )
}

const styles = StyleSheet.create({
  pending: { alignItems: 'center', gap: 12, paddingTop: 24 },
  pendingTitle: { fontSize: 20, textAlign: 'center' },
  pendingBody: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
})