import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

export function GuardToolsTab() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <SurfaceCard>
      <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold, fontSize: 16 }}>
        {t('nav.tools')}
      </Text>
      <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular, fontSize: 14, marginTop: 8 }}>
        {t('mobile.guard.toolsSlice2')}
      </Text>
    </SurfaceCard>
  )
}