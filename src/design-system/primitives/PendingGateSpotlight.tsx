import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { GateAlertCardBody } from '@/design-system/primitives/GateAlertCardBody'
import { GateLivePulseDot } from '@/design-system/primitives/GateLivePulseDot'
import { GateSpotlightSheen } from '@/design-system/primitives/GateSpotlightSheen'
import { gateSpotlightTitleKey, gateEntryVisual } from '@/features/resident/gateAlertPresentation'
import { canShowLeaveAtGate } from '@/features/resident/pendingGateUiRules'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  entries: GateEntry[]
  index: number
  onIndexChange: (next: number) => void
  onApprove: () => void
  onDeny: () => void
  onLeaveAtGate?: () => void
  onViewAll?: () => void
  onViewPhoto?: () => void
  slideResetKey?: number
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
  slideResetKey = 0,
  approveSucceeded = false,
  sheenToken = 0,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  if (entries.length === 0) {
    return null
  }
  const entry = entries[index] ?? entries[0]
  const visual = gateEntryVisual(entry.entryType)
  const titleKey = gateSpotlightTitleKey(entry.entryType)
  const slideLabel = visual.urgent ? t('resident.slideToAllowChildExit') : t('resident.slideToApprove')

  return (
    <Animated.View entering={FadeInDown.springify().damping(28).stiffness(320)} exiting={FadeOutUp.duration(220)}>
      <SurfaceCard
        style={visual.urgent ? { borderColor: tokens.danger, borderWidth: 1.5 } : undefined}
        accessibilityRole="region"
        accessibilityLabel={t(titleKey)}
      >
        <GateSpotlightSheen urgent={visual.urgent} playToken={sheenToken} />
        <View style={styles.topStrip}>
          <View style={styles.liveLabel}>
            <GateLivePulseDot urgent={visual.urgent} />
            <Text style={[styles.headerLabel, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
              {t(titleKey)}
            </Text>
          </View>
          <View style={styles.rightCluster}>
            {entries.length > 1 ? (
              <View style={styles.pager}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('resident.spotlightPrev')}
                  onPress={() => onIndexChange(Math.max(0, index - 1))}
                  style={styles.pagerHit}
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
                  style={styles.pagerHit}
                >
                  <ChevronRight size={18} color={tokens.textMuted} />
                </Pressable>
              </View>
            ) : null}
            {onViewAll ? (
              <TactileButton variant="ghost" label={t('resident.viewAllAlerts')} onPress={onViewAll} />
            ) : null}
          </View>
        </View>
        <GateAlertCardBody entry={entry} onViewPhoto={onViewPhoto} />
        <SlideToSubmitButton
          label={slideLabel}
          requireSlide
          tone={visual.urgent ? 'danger' : 'accent'}
          succeeded={approveSucceeded}
          resetKey={slideResetKey}
          onTrigger={onApprove}
        />
        <View style={styles.row}>
          <ConfirmTapButton
            label={t('resident.deny')}
            confirmLabel={t('resident.confirmDeny')}
            onConfirm={onDeny}
          />
          {canShowLeaveAtGate(entry.entryType) && onLeaveAtGate ? (
            <ConfirmTapButton
              label={t('resident.leaveAtGate')}
              confirmLabel={t('resident.confirmLeaveAtGate')}
              onConfirm={onLeaveAtGate}
            />
          ) : null}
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
    marginBottom: 12,
    gap: 8,
  },
  liveLabel: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  headerLabel: { fontSize: 15, flexShrink: 1 },
  rightCluster: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pager: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  pagerHit: { minWidth: 36, minHeight: 36, justifyContent: 'center', alignItems: 'center' },
  page: { fontSize: 13, minWidth: 48, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, marginTop: 12, flexWrap: 'wrap' },
})