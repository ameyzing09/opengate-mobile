import { StyleSheet, TextInput, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  value: string
  onChangeText: (text: string) => void
  placeholder?: string
  icon?: LucideIcon
  multiline?: boolean
  invalid?: boolean
  secureTextEntry?: boolean
  accessibilityLabel: string
  trailing?: ReactNode
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
}

export function PillInput({
  value,
  onChangeText,
  placeholder,
  icon: Icon,
  multiline = false,
  invalid = false,
  secureTextEntry = false,
  accessibilityLabel,
  trailing,
  autoCapitalize,
}: Props) {
  const { tokens } = useTheme()
  const [focused, setFocused] = useState(false)
  const radius = multiline ? tokens.radiusCard : tokens.radiusControl

  return (
    <View
      style={[
        styles.wrap,
        {
          minHeight: tokens.touchTarget,
          borderRadius: radius,
          paddingHorizontal: tokens.spaceSectionGap,
          paddingVertical: multiline ? tokens.spaceChipGap : 0,
          backgroundColor: tokens.bgInput,
          borderColor: invalid
            ? tokens.danger
            : focused
              ? tokens.accent
              : tokens.borderSubtle,
        },
      ]}
    >
      {Icon ? (
        <View style={{ marginRight: tokens.spaceChipGap }}>
          <Icon size={18} color={tokens.textMuted} />
        </View>
      ) : null}
      <TextInput
        accessibilityLabel={accessibilityLabel}
        multiline={multiline}
        placeholder={placeholder}
        placeholderTextColor={tokens.textMuted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          {
            color: tokens.textPrimary,
            fontFamily: fontFamilies.regular,
            letterSpacing: secureTextEntry ? undefined : 0,
            paddingVertical: multiline ? tokens.spaceChipGap / 2 : 0,
            alignSelf: multiline ? 'auto' : 'stretch',
          },
        ]}
      />
      {trailing}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    fontSize: 15,
    includeFontPadding: false,
  },
})
