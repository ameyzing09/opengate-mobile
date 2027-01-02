import { useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { Stack } from '@/design-system/primitives/Stack'
import { MyDuesPanel } from '@/features/resident/accounts/MyDuesPanel'
import { SocietyDocsPanel } from '@/features/resident/accounts/SocietyDocsPanel'
import { SocietyFinancesPanel } from '@/features/resident/accounts/SocietyFinancesPanel'
import { safeBack } from '@/features/shared/safeBack'

type Section = 'dues' | 'finances' | 'docs'

export function AccountsDocsScreen() {
  const { t } = useTranslation()
  const [section, setSection] = useState<Section>('dues')

  return (
    <ScreenShell title={t('accounts.title')} onBack={safeBack} scroll={false}>
      <Stack gap="section" style={{ flex: 1 }}>
        <SegmentedControl
          options={[
            { value: 'dues', label: t('mobile.accounts.tabDues') },
            { value: 'finances', label: t('mobile.accounts.tabFinances') },
            { value: 'docs', label: t('mobile.accounts.tabDocs') },
          ]}
          value={section}
          onChange={setSection}
        />
        <View style={{ flex: 1 }}>
          {section === 'dues' ? <MyDuesPanel /> : null}
          {section === 'finances' ? <SocietyFinancesPanel /> : null}
          {section === 'docs' ? <SocietyDocsPanel /> : null}
        </View>
      </Stack>
    </ScreenShell>
  )
}
