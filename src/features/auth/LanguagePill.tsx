import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { changeAppLocale } from '@/i18n'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

const LANGS = [
  { code: 'en' as const, labelKey: 'lang.en' },
  { code: 'mr' as const, labelKey: 'lang.mr' },
  { code: 'hi' as const, labelKey: 'lang.hi' },
]

export function LanguagePill() {
  const { t, i18n } = useTranslation()
  const { tokens } = useTheme()
  const active = (['en', 'mr', 'hi'].includes(i18n.language) ? i18n.language : 'en') as
    | 'en'
    | 'mr'
    | 'hi'

  return (
    <View
      style={[
        styles.wrap,
        {
          borderColor: tokens.borderSubtle,
          backgroundColor: tokens.bgGlass,
          borderRadius: tokens.radiusControl,
          padding: tokens.spaceChipGap / 2,
          gap: tokens.spaceChipGap / 4,
        },
      ]}
      accessibilityRole="tablist"
    >
      {LANGS.map((lang) => {
        const selected = lang.code === active
        return (
          <Pressable
            key={lang.code}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => void changeAppLocale(lang.code)}
            style={[
              styles.chip,
              {
                borderRadius: tokens.radiusControl,
                backgroundColor: selected ? tokens.accent : 'transparent',
                minWidth: tokens.touchTarget,
                minHeight: tokens.touchTarget,
                paddingHorizontal: tokens.spaceChipGap,
              },
            ]}
          >
            <Text
              style={{
                fontFamily: fontFamilies.semiBold,
                fontSize: 11,
                color: selected ? tokens.textOnAccent : tokens.textMuted,
              }}
            >
              {t(lang.labelKey)}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
  },
  chip: {
    justifyContent: 'center',
    alignItems: 'center',
  },
})
