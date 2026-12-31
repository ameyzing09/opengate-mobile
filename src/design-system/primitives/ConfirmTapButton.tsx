import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { hapticLight, hapticWarning } from '@/design-system/motion'

const ARM_MS = 3500

type Props = {
  label: string
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
  loading?: boolean
}

export function ConfirmTapButton({
  label,
  confirmLabel,
  onConfirm,
  disabled = false,
  loading = false,
}: Props) {
  const { tokens, mode } = useTheme()
  const [armed, setArmed] = useState(false)
  const active = armed && !disabled && !loading

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), ARM_MS)
    return () => clearTimeout(timer)
  }, [armed])

  const handlePress = () => {
    if (disabled || loading) return
    if (!armed) {
      void hapticWarning()
      setArmed(true)
      return
    }
    void hapticLight()
    setArmed(false)
    onConfirm()
  }

  const bg = active ? tokens.bgSurface : tokens.bgControl
  const border = active ? tokens.danger : mode === 'light' ? tokens.textMuted : tokens.borderSubtle
  const color = active ? tokens.danger : tokens.textPrimary
  const text = active ? confirmLabel : label

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      disabled={disabled || loading}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: tokens.touchTarget,
          backgroundColor: bg,
          borderColor: border,
          opacity: disabled ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tokens.accent} />
      ) : (
        <Text style={[styles.label, { color }]} accessibilityLiveRegion="polite">
          {text}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  label: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    textAlign: 'center',
  },
})