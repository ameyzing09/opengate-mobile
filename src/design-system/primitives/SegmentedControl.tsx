import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { useEffect, useState } from 'react'
import { BlurView } from 'expo-blur'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { SPRINGS, hapticSelection } from '@/design-system/motion'

export type SegmentOption<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  const { tokens, mode } = useTheme()
  const [width, setWidth] = useState(0)
  const segmentW = width / Math.max(options.length, 1)
  const index = options.findIndex((o) => o.value === value)
  const offset = useSharedValue(index * segmentW)

  useEffect(() => {
    offset.value = withSpring(index * segmentW, SPRINGS.snappy)
  }, [index, segmentW, offset])

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    width: segmentW,
  }))

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.track,
        {
          backgroundColor: tokens.bgGlass,
          borderColor: tokens.borderSubtle,
          borderRadius: tokens.radiusControl,
          minHeight: tokens.touchTarget,
        },
      ]}
    >
      <BlurView
        intensity={mode === 'light' ? 24 : 12}
        tint={mode === 'light' ? 'light' : 'dark'}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        style={[
          styles.pill,
          pillStyle,
          {
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.borderSubtle,
            top: tokens.spaceChipGap / 2,
            bottom: tokens.spaceChipGap / 2,
            left: tokens.spaceChipGap / 2,
            borderRadius: tokens.radiusControl,
          },
        ]}
      />
      {options.map((opt) => {
        const selected = opt.value === value
        return (
          <Pressable
            key={opt.value}
            style={[styles.segment, { paddingHorizontal: tokens.spaceChipGap }]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              void hapticSelection()
              onChange(opt.value)
            }}
          >
            <Text
              style={[
                styles.label,
                { color: selected ? tokens.textPrimary : tokens.textMuted },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  pill: {
    position: 'absolute',
    borderWidth: StyleSheet.hairlineWidth,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  label: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
  },
})