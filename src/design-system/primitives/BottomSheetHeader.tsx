import { Pressable, Text, View } from 'react-native'
import type { ReactNode } from 'react'
import { bottomSheetChromeStyles as styles } from '@/design-system/primitives/bottomSheetChrome'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  title: string
  closeAccessibilityLabel: string
  onRequestClose: () => void
  borderSubtle: string
  textPrimary: string
  headerAppend?: ReactNode
}

export function BottomSheetHeader({
  title,
  closeAccessibilityLabel,
  onRequestClose,
  borderSubtle,
  textPrimary,
  headerAppend,
}: Props) {
  return (
    <View style={styles.header}>
      <Text style={[styles.title, { color: textPrimary, fontFamily: fontFamilies.semiBold }]}>
        {title}
      </Text>
      <View style={styles.headerActions}>
        {headerAppend}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeAccessibilityLabel}
          hitSlop={12}
          onPress={onRequestClose}
          style={[styles.close, { borderColor: borderSubtle }]}
        >
          <Text style={[styles.closeGlyph, { color: textPrimary }]}>×</Text>
        </Pressable>
      </View>
    </View>
  )
}