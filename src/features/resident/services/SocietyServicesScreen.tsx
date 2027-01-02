import { useState } from 'react'
import { ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { SegmentedControl } from '@/design-system/primitives/SegmentedControl'
import { Stack } from '@/design-system/primitives/Stack'
import { AmenitiesPanel } from '@/features/resident/services/AmenitiesPanel'
import { HelpdeskPanel } from '@/features/resident/services/HelpdeskPanel'
import { safeBack } from '@/features/shared/safeBack'

type Section = 'helpdesk' | 'amenities'

export function SocietyServicesScreen() {
  const { t } = useTranslation()
  const [section, setSection] = useState<Section>('helpdesk')

  return (
    <ScreenShell title={t('services.title')} onBack={safeBack} scroll={false}>
      <ScrollView>
        <Stack gap="section">
          <SegmentedControl
            options={[
              { value: 'helpdesk', label: t('services.segment.helpdesk') },
              { value: 'amenities', label: t('services.segment.amenities') },
            ]}
            value={section}
            onChange={setSection}
          />
          {section === 'helpdesk' ? <HelpdeskPanel /> : <AmenitiesPanel />}
        </Stack>
      </ScrollView>
    </ScreenShell>
  )
}
