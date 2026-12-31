import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated'
import type { GateEntry } from '@/core/api/gateSchemas'
import { IconBadge } from '@/design-system/primitives/IconBadge'
import {
  formatGateAlertSubtitle,
  gateEntryVisual,
  gateSpotlightTitleKey,
} from '@/features/resident/gateAlertPresentation'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { useTranslation } from 'react-i18next'

type Props = {
  entry: GateEntry | null
  onPress: () => void
  onDismiss: () => void
}

const AUTO_DISMISS_MS = 4500

export function GateForegroundArrivalBanner({ entry, onPress, onDismiss }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()

  useEffect(() => {
    if (!entry) {
      return
    }
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [entry, onDismiss])

  if (!entry) {
    return null
  }

  const visual = gateEntryVisual(entry.entryType)
  const titleKey = gateSpotlightTitleKey(entry.entryType)

  return (
    <Animated.View
      entering={FadeInUp.springify()}
      exiting={FadeOutUp.duration(220)}
      style={[styles.wrap, { top: 8 }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(titleKey)}
        onPress={onPress}
        style={[styles.banner, { backgroundColor: tokens.bgElevated, borderColor: tokens.edgeHighlight }]}
      >
        <IconBadge icon={visual.icon} tone={visual.tone} size="sm" />
        <View style={styles.copy}>
          <Text style={[styles.title, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
            {t(titleKey)}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]} numberOfLines={2}>
            {formatGateAlertSubtitle(entry, t)}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 20 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  copy: { flex: 1, gap: 2 },
  title: { fontSize: 15 },
  sub: { fontSize: 13 },
})