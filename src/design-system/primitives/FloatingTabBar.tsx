import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useEffect } from 'react'
import type { LucideIcon } from 'lucide-react-native'
import { BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { SPRINGS, hapticSelection } from '@/design-system/motion'
import { floatingTabBarStyles as styles } from '@/design-system/primitives/floatingTabBarStyles'

export type TabItem = { id: string; label: string; icon: LucideIcon; badge?: number }

type Props = {
  items: TabItem[]
  activeId: string
  onSelect: (id: string) => void
  fabIcon?: LucideIcon
  fabLabel?: string
  onFab?: () => void
}

export function FloatingTabBar({ items, activeId, onSelect, fabIcon: FabIcon, onFab, fabLabel }: Props) {
  const { tokens, mode } = useTheme()
  const insets = useSafeAreaInsets()
  const activeIndex = items.findIndex((i) => i.id === activeId)
  const pillX = useSharedValue(0)
  const segmentW = useSharedValue(0)

  useEffect(() => {
    pillX.value = withSpring(activeIndex * segmentW.value, SPRINGS.snappy)
  }, [activeIndex, pillX, segmentW])

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
    width: segmentW.value,
  }))

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(12, insets.bottom) }]}>
      <View style={[styles.bar, { borderColor: tokens.borderSubtle }]}>
        <BlurView intensity={28} tint={mode === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
        <View
          style={styles.row}
          onLayout={(e) => {
            segmentW.value = e.nativeEvent.layout.width / items.length
          }}
        >
          <Animated.View style={[styles.pill, pillStyle, { backgroundColor: tokens.bgElevated }]} />
          {items.map((item) => {
            const Icon = item.icon
            const active = item.id === activeId
            return (
              <Pressable
                key={item.id}
                style={styles.tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  void hapticSelection()
                  onSelect(item.id)
                }}
              >
                <View>
                  <Icon size={20} color={active ? tokens.accent : tokens.textMuted} />
                  {item.badge && item.badge > 0 ? (
                    <View style={[styles.badge, { backgroundColor: tokens.warning }]}>
                      <Text style={[styles.badgeText, { color: tokens.textOnAccent, fontFamily: fontFamilies.semiBold }]}>
                        {item.badge > 9 ? '9+' : item.badge}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  style={{
                    fontFamily: fontFamilies.medium,
                    fontSize: 11,
                    color: active ? tokens.accent : tokens.textMuted,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>
      {FabIcon && onFab ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={fabLabel}
          onPress={() => {
            void hapticSelection()
            onFab()
          }}
          style={[
            styles.fab,
            {
              backgroundColor: tokens.accent,
              bottom: Math.max(28, insets.bottom) + 52,
            },
          ]}
        >
          <FabIcon size={24} color={tokens.textOnAccent} />
        </Pressable>
      ) : null}
    </View>
  )
}
