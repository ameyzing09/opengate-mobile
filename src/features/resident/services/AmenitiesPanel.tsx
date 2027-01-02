import { useCallback, useEffect, useMemo, useState } from 'react'
import { Text } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { Amenity, AmenityBooking } from '@/core/amenities/amenitySchemas'
import { dateStripKeys, formatDateKey } from '@/core/amenities/amenitySlotUtils'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { AmenityBookingCard } from '@/features/resident/services/AmenityBookingCard'
import { AmenityChipRow } from '@/features/resident/services/AmenityChipRow'
import { AmenityDateStrip } from '@/features/resident/services/AmenityDateStrip'
import { useServices } from '@/providers/ServicesProvider'

export function AmenitiesPanel() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { amenities } = useServices()
  const [list, setList] = useState<Amenity[]>([])
  const [bookings, setBookings] = useState<AmenityBooking[]>([])
  const [amenityId, setAmenityId] = useState<string>()
  const [today] = useState(() => new Date())
  const [dateKey, setDateKey] = useState(() => formatDateKey(new Date()))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const selected = list.find((row) => row.id === amenityId)
  const days = useMemo(
    () => dateStripKeys(today, selected?.maxAdvanceDays ?? 6),
    [selected?.maxAdvanceDays, today],
  )

  const refresh = useCallback(async () => {
    try {
      const amenitiesList = (await amenities.listAmenities()).filter((row) => row.isActive)
      setList(amenitiesList)
      const resolvedId = amenityId ?? amenitiesList[0]?.id
      if (resolvedId && !amenityId) setAmenityId(resolvedId)
      if (resolvedId) {
        setBookings(await amenities.listBookings({ amenityId: resolvedId, date: dateKey }))
      }
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [amenities, amenityId, dateKey])

  useFocusEffect(
    useCallback(() => {
      void refresh()
    }, [refresh]),
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const cancel = async (bookingId: string) => {
    setBusyId(bookingId)
    try {
      await amenities.cancelBooking(bookingId)
      await refresh()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Stack gap="section">
      <TactileButton
        label={t('mobile.community.bookSlot')}
        onPress={() => router.push('/(resident)/book-amenity')}
      />
      {loading ? <SkeletonList count={3} /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {error}
          </Text>
          <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
        </>
      ) : null}
      {!loading && !error ? (
        <>
          <AmenityChipRow
            items={list}
            activeId={amenityId}
            onPick={(id) => {
              setAmenityId(id)
            }}
          />
          <AmenityDateStrip
            days={days}
            value={dateKey}
            onPick={(key) => {
              setDateKey(key)
            }}
          />
          {bookings.length === 0 ? (
            <SurfaceCard>
              <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
                {t('amenities.slotsEmpty')}
              </Text>
            </SurfaceCard>
          ) : (
            bookings.map((booking) => (
              <AmenityBookingCard
                key={booking.id}
                booking={booking}
                busy={busyId === booking.id}
                onCancel={() => void cancel(booking.id)}
              />
            ))
          )}
        </>
      ) : null}
    </Stack>
  )
}
