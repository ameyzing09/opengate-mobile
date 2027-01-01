import { useMemo, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

const HOUR_CHIPS = [4, 12, 24, 48] as const

export function CreateGuestPassScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { guestPasses } = useServices()
  const [guestName, setGuestName] = useState('')
  const [hours, setHours] = useState<(typeof HOUR_CHIPS)[number]>(12)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canSubmit = guestName.trim().length > 0 && !loading
  const validityLabel = useMemo(() => t(`mobile.passes.validityH.${hours}`), [hours, t])

  const submit = async () => {
    if (!canSubmit) return
    setLoading(true)
    setError(null)
    const validFrom = new Date()
    const validUntil = new Date(validFrom.getTime() + hours * 60 * 60 * 1000)
    try {
      await guestPasses.create({
        guestName: guestName.trim(),
        validFrom: validFrom.toISOString(),
        validUntil: validUntil.toISOString(),
      })
      safeBack()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScreenShell title={t('passes.createTitle')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
          <Stack gap="section">
            <PillInput
              accessibilityLabel={t('passes.guestName')}
              placeholder={t('passes.guestName')}
              value={guestName}
              onChangeText={setGuestName}
            />
            <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.medium }}>{validityLabel}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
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
            <TactileButton
              label={t('passes.createAction')}
              loading={loading}
              disabled={!canSubmit}
              onPress={() => void submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  )
}
