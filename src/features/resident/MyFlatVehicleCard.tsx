import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Vehicle } from '@/core/vehicles/vehicleSchemas'
import { Badge } from '@/design-system/primitives/Badge'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  vehicle: Vehicle
  removing: boolean
  onRemove: () => void
}

export function MyFlatVehicleCard({ vehicle, removing, onRemove }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()

  return (
    <SurfaceCard>
      <Stack gap="chip">
        <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold, color: tokens.textPrimary }]}>
          {vehicle.displayPlate}
        </Text>
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
          {t(`vehicles.type.${vehicle.vehicleType}`)}
        </Text>
        {vehicle.makeModel ? (
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>{vehicle.makeModel}</Text>
        ) : null}
        {vehicle.stickerNumber ? (
          <Badge label={t('vehicles.sticker', { number: vehicle.stickerNumber })} tone="accent" />
        ) : null}
        <ConfirmTapButton
          label={t('vehicles.remove')}
          confirmLabel={t('flatKyc.confirmDelete')}
          loading={removing}
          onConfirm={onRemove}
        />
      </Stack>
    </SurfaceCard>
  )
}
