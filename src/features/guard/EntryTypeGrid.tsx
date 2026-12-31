import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { QuickEntryType } from '@/features/guard/useQuickEntrySheet'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

const TYPES: QuickEntryType[] = ['VISITOR', 'DELIVERY', 'DAILY_HELP', 'CHILD_EXIT']

type Props = {
  value: QuickEntryType
  onChange: (value: QuickEntryType) => void
}

export function EntryTypeGrid({ value, onChange }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()

  return (
    <View style={styles.grid}>
      {TYPES.map((type) => {
        const selected = value === type
        const danger = type === 'CHILD_EXIT'
        const accent = selected ? (danger ? tokens.danger : tokens.accent) : tokens.borderSubtle
        const textColor = selected ? (danger ? tokens.danger : tokens.accent) : tokens.textPrimary
        return (
          <Pressable
            key={type}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(type)}
            style={[
              styles.cell,
              {
                minHeight: tokens.touchTarget,
                borderColor: accent,
                backgroundColor: selected ? tokens.bgInput : tokens.bgSheet,
              },
            ]}
          >
            <Text
              numberOfLines={2}
              style={[styles.label, { color: textColor, fontFamily: fontFamilies.semiBold }]}
            >
              {t(`entryType.${type}`)}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cell: {
    width: '48%',
    flexGrow: 1,
    flexBasis: '46%',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 13, textAlign: 'center' },
})