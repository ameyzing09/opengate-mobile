import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/design-system/primitives/Badge'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  title: string
  badge: string
  meta?: string
  removing: boolean
  onRemove: () => void
}

export function FlatDirectoryItemCard({ title, badge, meta, removing, onRemove }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <SurfaceCard>
      <Stack gap="chip">
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>{title}</Text>
        <Badge label={badge} />
        {meta ? (
          <Text style={[tabularNums, { color: tokens.textMuted, fontFamily: fontFamilies.regular }]}>
            {meta}
          </Text>
        ) : null}
        <ConfirmTapButton
          label={t('flatKyc.delete')}
          confirmLabel={t('flatKyc.confirmDelete')}
          loading={removing}
          onConfirm={onRemove}
        />
      </Stack>
    </SurfaceCard>
  )
}
