import { useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { GuardVerifyOtpPanel } from '@/features/guard/tools/GuardVerifyOtpPanel'
import { GuardDailyHelpPanel } from '@/features/guard/tools/GuardDailyHelpPanel'
import { GuardVehicleLookupPanel } from '@/features/guard/tools/GuardVehicleLookupPanel'
import { useTheme } from '@/design-system/ThemeProvider'

type ToolSegment = 'otp' | 'dailyHelp' | 'vehicles'

type Props = { onPassVerified: () => void }

export function GuardToolsTab({ onPassVerified }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const [segment, setSegment] = useState<ToolSegment>('otp')

  const options = [
    { value: 'otp' as const, label: t('mobile.guard.segmentOtp') },
    { value: 'dailyHelp' as const, label: t('mobile.guard.segmentDailyHelp') },
    { value: 'vehicles' as const, label: t('mobile.guard.segmentVehicles') },
  ]

  return (
    <View style={{ gap: tokens.spaceSectionGap }}>
      <SegmentedControl options={options} value={segment} onChange={setSegment} />
      {segment === 'otp' ? <GuardVerifyOtpPanel onVerified={onPassVerified} /> : null}
      {segment === 'dailyHelp' ? <GuardDailyHelpPanel /> : null}
      {segment === 'vehicles' ? <GuardVehicleLookupPanel /> : null}
    </View>
  )
}