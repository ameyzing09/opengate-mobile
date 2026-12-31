import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { SlideToSubmitButton } from '@/design-system/primitives/SlideToSubmitButton'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { useState } from 'react'

type Props = {
  visitorName: string
  flatLabel: string
  succeeded?: boolean
  slideResetKey?: number
  onApprove?: () => void
  onDeny?: () => void
}

export function PendingGateSpotlight({
  visitorName,
  flatLabel,
  succeeded: succeededProp,
  slideResetKey = 0,
  onApprove,
  onDeny,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const [internalSucceeded, setInternalSucceeded] = useState(false)
  const controlled = succeededProp !== undefined
  const succeeded = controlled ? succeededProp : internalSucceeded

  return (
    <SurfaceCard>
      <View style={styles.header}>
        <Badge tone="accent" label={t('gate.pending')} />
        <Text style={[styles.flat, { color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
          {flatLabel}
        </Text>
      </View>
      <Text style={[styles.name, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
        {visitorName}
      </Text>
      <SlideToSubmitButton
        label={t('gate.slideToAllow')}
        requireSlide
        succeeded={succeeded}
        resetKey={slideResetKey}
        onTrigger={() => {
          if (!controlled) setInternalSucceeded(true)
          onApprove?.()
        }}
      />
      <View style={styles.row}>
        <ConfirmTapButton
          label={t('gate.deny')}
          confirmLabel={t('gate.confirmDeny')}
          onConfirm={() => onDeny?.()}
        />
        <ConfirmTapButton
          label={t('gate.leaveAtGate')}
          confirmLabel={t('gate.confirmLeave')}
          onConfirm={() => onDeny?.()}
        />
      </View>
    </SurfaceCard>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  flat: { fontSize: 13 },
  name: { fontSize: 20, marginVertical: 12 },
  row: { flexDirection: 'row', gap: 12, marginTop: 12 },
})