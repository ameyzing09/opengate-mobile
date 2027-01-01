import { BottomSheetTextInput } from '@gorhom/bottom-sheet'
import type { LucideIcon } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  value: string
  onChangeText: (text: string) => void
  placeholder?: string
  icon?: LucideIcon
  invalid?: boolean
  accessibilityLabel: string
  trailing?: ReactNode
  returnKeyType?: 'done' | 'next' | 'default'
}

export function BottomSheetPillInput({
  value,
  onChangeText,
  placeholder,
  icon: Icon,
  invalid = false,
  accessibilityLabel,
  trailing,
  returnKeyType = 'done',
}: Props) {
  const { tokens } = useTheme()
  const [focused, setFocused] = useState(false)

  return (
    <View
      style={[
        styles.wrap,
        {
          minHeight: tokens.touchTarget,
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
      <BottomSheetTextInput
        accessibilityLabel={accessibilityLabel}
        placeholder={placeholder}
        placeholderTextColor={tokens.textMuted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType={returnKeyType}
        style={[
          styles.input,
          { color: tokens.textPrimary, fontFamily: fontFamilies.regular },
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
    borderRadius: 9999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  icon: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, paddingVertical: 4, letterSpacing: 0 },
})