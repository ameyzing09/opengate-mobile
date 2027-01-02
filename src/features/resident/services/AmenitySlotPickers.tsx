import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Amenity } from '@/core/amenities/amenitySchemas'
import {
  bookingHours,
  formatSlotTime,
  type SlotRow,
} from '@/core/amenities/amenitySlotUtils'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = {
  amenity: Amenity
  slots: SlotRow[]
  startAt?: string
  endAt?: string
  occupied: (startsAt: string, endsAt: string) => boolean
  onPickStart: (startsAt: string, endsAt: string) => void
  onPickEnd: (endsAt: string) => void
}

export function AmenitySlotPickers({
  amenity,
  slots,
  startAt,
  endAt,
  occupied,
  onPickStart,
  onPickEnd,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <Stack gap="control">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
        {slots.map((slot) => (
          <TactileButton
            key={slot.startsAt}
            variant={startAt === slot.startsAt ? 'primary' : 'ghost'}
            label={formatSlotTime(slot.startsAt)}
            disabled={occupied(slot.startsAt, slot.endsAt)}
            onPress={() => onPickStart(slot.startsAt, slot.endsAt)}
          />
        ))}
      </View>
      {startAt
        ? slots
            .filter((slot) => slot.endsAt > startAt)
            .map((slot) => {
              const hours = bookingHours(startAt, slot.endsAt)
              const allowed = hours <= amenity.maxBookingHours && !occupied(startAt, slot.endsAt)
              return (
                <TactileButton
                  key={`end-${slot.endsAt}`}
                  variant={endAt === slot.endsAt ? 'primary' : 'ghost'}
                  label={`${t('mobile.community.endSlot')} ${formatSlotTime(slot.endsAt)}`}
                  disabled={!allowed}
                  onPress={() => onPickEnd(slot.endsAt)}
                />
              )
            })
        : null}
    </Stack>
  )
}
