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
  const radius = multiline ? 22 : 9999

  return (
    <View
      style={[
        styles.wrap,
        {
          minHeight: tokens.touchTarget,
          borderRadius: radius,
          paddingVertical: multiline ? 8 : 0,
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
        <View style={styles.icon}>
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
        style={[
          styles.input,
          {
            color: tokens.textPrimary,
            fontFamily: fontFamilies.regular,
            letterSpacing: secureTextEntry ? undefined : 0,
            minHeight: multiline ? undefined : tokens.touchTarget,
            paddingVertical: multiline ? 4 : 0,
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
    paddingHorizontal: 14,
  },
  icon: { marginRight: 8 },
  input: {
    flex: 1,
    fontSize: 15,
  },
})
