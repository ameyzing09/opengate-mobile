import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronRight } from 'lucide-react-native'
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
  const insets = useSafeAreaInsets()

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
      testID="gate-arrival-banner-root"
      entering={FadeInUp.springify()}
      exiting={FadeOutUp.duration(220)}
      style={[
        styles.wrap,
        {
          top: insets.top + tokens.spaceControlGap,
          paddingHorizontal: tokens.spaceSectionGap,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(titleKey)}
        onPress={onPress}
        style={[
          styles.banner,
          {
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.edgeHighlight,
            borderRadius: tokens.radiusCard,
            gap: tokens.spaceControlGap,
            padding: tokens.spaceControlGap,
            maxWidth: tokens.shellMax,
          },
        ]}
      >
        <IconBadge icon={visual.icon} tone={visual.tone} size="sm" />
        <View style={[styles.copy, { minWidth: 0, flex: 1 }]}>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[styles.title, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}
          >
            {t(titleKey)}
          </Text>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[styles.sub, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}
          >
            {formatGateAlertSubtitle(entry, t)}
          </Text>
        </View>
        <ChevronRight size={18} color={tokens.textMuted} />
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, zIndex: 20, alignItems: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  copy: { gap: 2 },
  title: { fontSize: 15 },
  sub: { fontSize: 13 },
})