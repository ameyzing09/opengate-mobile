import { useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { BottomSheetPillInput } from '@/design-system/primitives/BottomSheetPillInput'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import type { GuestPass } from '@/core/passes/passSchemas'
import { useServices } from '@/providers/ServicesProvider'

const HOUR_CHIPS = [4, 12, 24, 48] as const

type Props = {
  open: boolean
  onClose: () => void
  onCreated: (pass: GuestPass) => void
}

export function CreateGuestPassSheet({ open, onClose, onCreated }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { guestPasses } = useServices()
  const [guestName, setGuestName] = useState('')
  const [hours, setHours] = useState<(typeof HOUR_CHIPS)[number]>(12)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canSubmit = guestName.trim().length > 0 && !loading

  const validityLabel = useMemo(
    () => t(`mobile.passes.validityH.${hours}`),
    [hours, t],
  )

  const submit = async () => {
    if (!canSubmit) return
    setLoading(true)
    setError(null)
    const validFrom = new Date()
    const validUntil = new Date(validFrom.getTime() + hours * 60 * 60 * 1000)
    try {
      const pass = await guestPasses.create({
        guestName: guestName.trim(),
        validFrom: validFrom.toISOString(),
        validUntil: validUntil.toISOString(),
      })
      onCreated(pass)
      setGuestName('')
      onClose()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <BottomSheet
      open={open}
      title={t('passes.createTitle')}
      onClose={onClose}
      closeAccessibilityLabel={t('a11y.close')}
      snapPoints={['60%', '88%']}
      footer={
        <TactileButton
          label={t('passes.createAction')}
          loading={loading}
          disabled={!canSubmit}
          onPress={() => void submit()}
        />
      }
    >
      <View style={[styles.wrap, { gap: tokens.spaceControlGap }]}>
        <BottomSheetPillInput
          accessibilityLabel={t('passes.guestName')}
          placeholder={t('passes.guestName')}
          value={guestName}
          onChangeText={setGuestName}
        />
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.medium }}>
          {validityLabel}
        </Text>
        <View style={styles.chips}>
          {HOUR_CHIPS.map((chip) => (
            <TactileButton
              key={chip}
              variant={hours === chip ? 'primary' : 'ghost'}
              label={t(`mobile.passes.validityH.${chip}`)}
              onPress={() => setHours(chip)}
            />
          ))}
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {error}
          </Text>
        ) : null}
      </View>
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})