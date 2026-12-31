import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { GateAlertCardBody } from '@/design-system/primitives/GateAlertCardBody'
import { GateLivePulseDot } from '@/design-system/primitives/GateLivePulseDot'
import { GateSpotlightSheen } from '@/design-system/primitives/GateSpotlightSheen'
import { gateSpotlightTitleKey, gateEntryVisual } from '@/features/resident/gateAlertPresentation'
import { canShowLeaveAtGate } from '@/features/resident/pendingGateUiRules'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { hapticLight } from '@/design-system/motion'

type Props = {
  entries: GateEntry[]
  index: number
  onIndexChange: (next: number) => void
  onApprove: () => void
  onDeny: () => void
  onLeaveAtGate?: () => void
  onViewAll?: () => void
  onViewPhoto?: () => void
  approveSucceeded?: boolean
  sheenToken?: number
}

export function PendingGateSpotlight({
  entries,
  index,
  onIndexChange,
  onApprove,
  onDeny,
  onLeaveAtGate,
  onViewAll,
  onViewPhoto,
  approveSucceeded = false,
  sheenToken = 0,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  if (entries.length === 0) {
    return null
  }
  const activeEntry = entries[index] ?? entries[0]
  const visual = gateEntryVisual(activeEntry.entryType)
  const titleKey = gateSpotlightTitleKey(activeEntry.entryType)
  const slideLabel = visual.urgent ? t('resident.slideToAllowChildExit') : t('resident.slideToApprove')

  return (
    <Animated.View entering={FadeInDown.springify().damping(28).stiffness(320)} exiting={FadeOutUp.duration(220)}>
      <SurfaceCard
        style={visual.urgent ? { borderColor: tokens.danger, borderWidth: 1.5 } : undefined}
        accessibilityRole="region"
        accessibilityLabel={t(titleKey)}
      >
        <GateSpotlightSheen urgent={visual.urgent} playToken={sheenToken} />
        <View
          style={[
            styles.topStrip,
            { gap: tokens.spaceControlGap, marginBottom: tokens.spaceControlGap },
          ]}
        >
          <View style={[styles.liveLabel, { gap: tokens.spaceControlGap, flex: 1, minWidth: 0 }]}>
            <GateLivePulseDot urgent={visual.urgent} />
            <Text
              numberOfLines={2}
              style={[styles.headerLabel, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}
            >
              {t(titleKey)}
            </Text>
          </View>
          <View
            style={[
              styles.rightCluster,
              { gap: tokens.spaceControlGap, flexShrink: 0 },
            ]}
          >
            {entries.length > 1 ? (
              <View style={[styles.pager, { gap: tokens.spaceChipGap }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('resident.spotlightPrev')}
                  onPress={() => onIndexChange(Math.max(0, index - 1))}
                  style={[styles.pagerHit, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
                >
                  <ChevronLeft size={18} color={tokens.textMuted} />
                </Pressable>
                <Text style={[styles.page, tabularNums, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
                  {index + 1} / {entries.length}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('resident.spotlightNext')}
                  onPress={() => onIndexChange(Math.min(entries.length - 1, index + 1))}
                  style={[styles.pagerHit, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
                >
                  <ChevronRight size={18} color={tokens.textMuted} />
                </Pressable>
              </View>
            ) : null}
            {onViewAll ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('resident.viewAllAlerts')}
                onPress={() => {
                  void hapticLight()
                  onViewAll()
                }}
                style={[styles.viewAllHit, { minHeight: tokens.touchTarget }]}
              >
                <Text style={[styles.viewAllLabel, { color: tokens.accent, fontFamily: fontFamilies.semiBold }]}>
                  {t('resident.viewAllAlerts')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <GateAlertCardBody entry={activeEntry} onViewPhoto={onViewPhoto} />
        <View key={activeEntry.id}>
          <SlideToSubmitButton
            label={slideLabel}
            requireSlide
            tone={visual.urgent ? 'danger' : 'accent'}
            succeeded={approveSucceeded}
            resetKey={activeEntry.id}
            onTrigger={onApprove}
          />
          <View style={[styles.row, { gap: tokens.spaceControlGap, marginTop: tokens.spaceControlGap }]}>
            <ConfirmTapButton
              label={t('resident.deny')}
              confirmLabel={t('resident.confirmDeny')}
              onConfirm={onDeny}
            />
            {canShowLeaveAtGate(activeEntry.entryType) && onLeaveAtGate ? (
              <ConfirmTapButton
                label={t('resident.leaveAtGate')}
                confirmLabel={t('resident.confirmLeaveAtGate')}
                onConfirm={onLeaveAtGate}
              />
            ) : null}
          </View>
        </View>
      </SurfaceCard>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  topStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveLabel: { flexDirection: 'row', alignItems: 'center' },
  headerLabel: { fontSize: 15, flex: 1, minWidth: 0 },
  rightCluster: { flexDirection: 'row', alignItems: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center' },
  pagerHit: { justifyContent: 'center', alignItems: 'center' },
  page: { fontSize: 13, minWidth: 48, textAlign: 'center' },
  viewAllHit: { justifyContent: 'center', paddingHorizontal: 4 },
  viewAllLabel: { fontSize: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
})