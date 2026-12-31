import { StyleSheet, View } from 'react-native'
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from 'react-native-reanimated'
import type { GateEntry } from '@/core/api/gateSchemas'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { GateAlertCardBody } from '@/design-system/primitives/GateAlertCardBody'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { gateEntryVisual } from '@/features/resident/gateAlertPresentation'
import { canShowLeaveAtGate } from '@/features/resident/pendingGateUiRules'
import { useTheme } from '@/design-system/ThemeProvider'
import { useTranslation } from 'react-i18next'

type Props = {
  entry: GateEntry
  onApprove: () => void
  onDeny: () => void
  onLeaveAtGate?: () => void
  onViewPhoto?: () => void
  slideResetKey: number
  approveSucceeded: boolean
}

export function GatePendingAlertCard({
  entry,
  onApprove,
  onDeny,
  onLeaveAtGate,
  onViewPhoto,
  slideResetKey,
  approveSucceeded,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const visual = gateEntryVisual(entry.entryType)
  const slideLabel = visual.urgent ? t('resident.slideToAllowChildExit') : t('resident.slideToApprove')

  return (
    <Animated.View layout={LinearTransition} entering={FadeInDown.springify()} exiting={FadeOutUp.duration(220)}>
      <SurfaceCard
        style={visual.urgent ? { borderColor: tokens.danger, borderWidth: 1.5 } : undefined}
        accessibilityRole="summary"
      >
        <GateAlertCardBody entry={entry} onViewPhoto={onViewPhoto} />
        <View style={{ gap: tokens.spaceControlGap }}>
          <SlideToSubmitButton
            label={slideLabel}
            requireSlide
            tone={visual.urgent ? 'danger' : 'accent'}
            succeeded={approveSucceeded}
            resetKey={slideResetKey}
            onTrigger={onApprove}
          />
          <View style={[styles.row, { gap: tokens.spaceControlGap }]}>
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
        </View>
      </SurfaceCard>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
})