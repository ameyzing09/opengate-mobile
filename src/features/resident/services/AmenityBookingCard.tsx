import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { AmenityBooking } from '@/core/amenities/amenitySchemas'
import { formatSlotTime } from '@/core/amenities/amenitySlotUtils'
import { Badge } from '@/design-system/primitives/Badge'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  booking: AmenityBooking
  busy: boolean
  onCancel: () => void
}

export function AmenityBookingCard({ booking, busy, onCancel }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <SurfaceCard>
      <Stack gap="control">
        <Text style={[{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }, tabularNums]}>
          {t('amenities.slotRange', {
            start: formatSlotTime(booking.startsAt),
            end: formatSlotTime(booking.endsAt),
          })}
        </Text>
        <Badge
          label={booking.isOwnFlat ? t('amenities.yourBooking') : t('amenities.booked')}
          tone={booking.isOwnFlat ? 'accent' : 'neutral'}
        />
        {booking.isOwnFlat && booking.status === 'CONFIRMED' ? (
          <ConfirmTapButton
            label={t('amenities.cancelBooking')}
            confirmLabel={t('helpdesk.confirmCancel')}
            loading={busy}
            onConfirm={onCancel}
          />
        ) : null}
      </Stack>
    </SurfaceCard>
  )
}
