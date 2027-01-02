import { useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { Stack } from '@/design-system/primitives/Stack'
import { FlatDirectoryPanel } from '@/features/resident/flat/FlatDirectoryPanel'
import { FamilyInvitePanel } from '@/features/resident/flat/FamilyInvitePanel'
import { TenantKycPanel } from '@/features/resident/flat/TenantKycPanel'
import { safeBack } from '@/features/shared/safeBack'

type Section = 'directory' | 'family' | 'kyc'

export function MyFlatKycScreen() {
  const { t } = useTranslation()
  const [section, setSection] = useState<Section>('directory')

  return (
    <ScreenShell title={t('flatKyc.title')} onBack={safeBack} scroll={false}>
      <Stack gap="section" style={{ flex: 1 }}>
        <SegmentedControl
          options={[
            { value: 'directory', label: t('mobile.flatKyc.tabDirectory') },
            { value: 'family', label: t('mobile.flatKyc.tabFamilyQr') },
            { value: 'kyc', label: t('mobile.flatKyc.tabTenantKyc') },
          ]}
          value={section}
          onChange={setSection}
        />
        <View style={{ flex: 1 }}>
          {section === 'directory' ? <FlatDirectoryPanel /> : null}
          <View style={section === 'family' ? { flex: 1 } : { display: 'none' }}>
            <FamilyInvitePanel />
          </View>
          {section === 'kyc' ? <TenantKycPanel /> : null}
        </View>
      </Stack>
    </ScreenShell>
  )
}
