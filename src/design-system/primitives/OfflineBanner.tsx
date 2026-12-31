import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = { offline?: boolean }

export function OfflineBanner({ offline = false }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  if (!offline) return null

  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: tokens.warning + '33', borderColor: tokens.warning }]}
    >
      <Text style={[styles.text, { color: tokens.warning, fontFamily: fontFamilies.semiBold }]}>
        {t('app.offline')}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  text: { fontSize: 13 },
})