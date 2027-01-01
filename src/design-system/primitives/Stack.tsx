import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import type { ReactNode } from 'react'
import { layoutTokens } from '@/design-system/tokens'

type Gap = 'chip' | 'control' | 'section'

const gapMap: Record<Gap, number> = {
  chip: layoutTokens.spaceChipGap,
  control: layoutTokens.spaceControlGap,
  section: layoutTokens.spaceSectionGap,
}

type Props = {
  gap?: Gap
  children: ReactNode
  style?: StyleProp<ViewStyle>
}

export function Stack({ gap = 'control', children, style }: Props) {
  return <View style={[styles.stack, { gap: gapMap[gap] }, style]}>{children}</View>
}

const styles = StyleSheet.create({
  stack: { width: '100%' },
})