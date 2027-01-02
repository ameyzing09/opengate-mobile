import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { isIsoDate } from '@/core/http/isoDate'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

export function AddLeaseScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { kyc } = useServices()
  const [tenantFullName, setTenantFullName] = useState('')
  const [tenantPhone, setTenantPhone] = useState('')
  const [tenantEmail, setTenantEmail] = useState('')
  const [leaseStartDate, setLeaseStartDate] = useState('')
  const [leaseEndDate, setLeaseEndDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (!isIsoDate(leaseStartDate.trim()) || !isIsoDate(leaseEndDate.trim())) {
      setError(t('mobile.kyc.invalidDates'))
      return
    }
    if (!(leaseEndDate.trim() > leaseStartDate.trim())) {
      setError(t('mobile.kyc.leaseEndAfterStart'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      await kyc.createLease({
        tenantFullName,
        tenantPhone,
        tenantEmail,
        leaseStartDate,
        leaseEndDate,
      })
      safeBack()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell title={t('mobile.kyc.addLease')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          <Stack gap="control">
            <PillInput
              accessibilityLabel={t('kyc.tenantName')}
              placeholder={t('kyc.tenantName')}
              value={tenantFullName}
              onChangeText={setTenantFullName}
            />
            <PillInput
              accessibilityLabel={t('kyc.tenantPhone')}
              placeholder={t('kyc.tenantPhone')}
              value={tenantPhone}
              onChangeText={setTenantPhone}
            />
            <PillInput
              accessibilityLabel={t('mobile.kyc.leaseEmail')}
              placeholder={t('mobile.kyc.leaseEmail')}
              value={tenantEmail}
              onChangeText={setTenantEmail}
            />
            <PillInput
              accessibilityLabel={t('kyc.leaseStart')}
              placeholder={t('kyc.leaseStart')}
              value={leaseStartDate}
              onChangeText={setLeaseStartDate}
            />
            <PillInput
              accessibilityLabel={t('kyc.leaseEnd')}
              placeholder={t('kyc.leaseEnd')}
              value={leaseEndDate}
              onChangeText={setLeaseEndDate}
            />
            {error ? (
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
            ) : null}
            <TactileButton
              label={t('flatKyc.save')}
              loading={saving}
              disabled={
                saving ||
                tenantFullName.trim().length === 0 ||
                tenantPhone.trim().length === 0 ||
                leaseStartDate.trim().length === 0 ||
                leaseEndDate.trim().length === 0
              }
              onPress={() => void submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  )
}
