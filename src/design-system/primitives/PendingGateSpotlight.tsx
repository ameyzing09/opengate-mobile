import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { Badge } from '@/design-system/primitives/Badge'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { canShowLeaveAtGate } from '@/features/resident/pendingGateUiRules'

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
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  if (entries.length === 0) {
    return null
  }
  const entry = entries[index] ?? entries[0]
  const urgent = entry.entryType === 'CHILD_EXIT'
  const flatLabel = [entry.wing, entry.flatNumber].filter(Boolean).join('-')
  const slideLabel = urgent ? t('resident.slideToAllowChildExit') : t('resident.slideToApprove')

  return (
    <SurfaceCard
      style={urgent ? { borderColor: tokens.danger, borderWidth: 1.5 } : undefined}
      accessibilityRole="region"
      accessibilityLabel={
        urgent ? t('resident.childSecurityAlert') : t('resident.actionNeededAtGate')
      }
    >
      <View style={[styles.strip, urgent ? { backgroundColor: tokens.danger } : null]} />
      <View style={styles.header}>
        <Badge tone={urgent ? 'danger' : 'accent'} label={t('gate.pending')} />
        <View style={styles.pager}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('resident.spotlightPrev')}
            onPress={() => onIndexChange(Math.max(0, index - 1))}
            style={{ minWidth: tokens.touchTarget, minHeight: tokens.touchTarget, justifyContent: 'center' }}
          >
            <ChevronLeft size={18} color={tokens.textMuted} />
          </Pressable>
          <Text style={[styles.page, { color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
            {index + 1} / {entries.length}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('resident.spotlightNext')}
            onPress={() => onIndexChange(Math.min(entries.length - 1, index + 1))}
            style={{ minWidth: tokens.touchTarget, minHeight: tokens.touchTarget, justifyContent: 'center' }}
          >
            <ChevronRight size={18} color={tokens.textMuted} />
          </Pressable>
        </View>
        {onViewAll ? (
          <TactileButton variant="ghost" label={t('resident.viewAllAlerts')} onPress={onViewAll} />
        ) : null}
      </View>
      <Text style={[styles.flat, { color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
        {flatLabel}
      </Text>
      <Text style={[styles.name, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
        {entry.visitorName ?? t(`entryType.${entry.entryType}`)}
      </Text>
      {entry.hasPhoto && onViewPhoto ? (
        <TactileButton variant="ghost" label={t('resident.viewPhoto')} onPress={onViewPhoto} />
      ) : null}
      <SlideToSubmitButton
        label={slideLabel}
        requireSlide
        tone={urgent ? 'danger' : 'accent'}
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
  )
}

const styles = StyleSheet.create({
  strip: { height: 4, borderRadius: 4, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  pager: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  page: { fontSize: 13 },
  flat: { fontSize: 13, marginTop: 8 },
  name: { fontSize: 20, marginVertical: 12 },
  row: { flexDirection: 'row', gap: 12, marginTop: 12, flexWrap: 'wrap' },
})