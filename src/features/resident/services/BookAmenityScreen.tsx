import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { Amenity } from '@/core/amenities/amenitySchemas'
import {
  buildSlotsForDay,
  dateStripKeys,
  formatDateKey,
} from '@/core/amenities/amenitySlotUtils'
import { ApiRequestError, getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { AmenityChipRow } from '@/features/resident/services/AmenityChipRow'
import { AmenityDateStrip } from '@/features/resident/services/AmenityDateStrip'
import { AmenitySlotPickers } from '@/features/resident/services/AmenitySlotPickers'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

export function BookAmenityScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { amenities } = useServices()
  const loadGen = useRef(0)
  const holdSubmitError = useRef(false)
  const [list, setList] = useState<Amenity[]>([])
  const [amenityId, setAmenityId] = useState<string>()
  const [today] = useState(() => new Date())
  const [dateKey, setDateKey] = useState(() => formatDateKey(new Date()))
  const [startAt, setStartAt] = useState<string>()
  const [endAt, setEndAt] = useState<string>()
  const [purpose, setPurpose] = useState('')
  const [booked, setBooked] = useState<{ startsAt: string; endsAt: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const selected = list.find((row) => row.id === amenityId)
  const days = useMemo(
    () => dateStripKeys(today, selected?.maxAdvanceDays ?? 6),
    [selected?.maxAdvanceDays, today],
  )
  const slots = useMemo(
    () => (selected ? buildSlotsForDay(selected, dateKey, []) : []),
    [dateKey, selected],
  )
  const occupied = (startsAt: string, endsAt: string) =>
    booked.some((row) => row.startsAt < endsAt && row.endsAt > startsAt)
  const firstFree = slots.find((slot) => !occupied(slot.startsAt, slot.endsAt))
  const resolvedStart =
    startAt && slots.some((slot) => slot.startsAt === startAt) ? startAt : firstFree?.startsAt
  const resolvedEnd =
    endAt && resolvedStart && endAt > resolvedStart ? endAt : firstFree?.endsAt

  const refresh = useCallback(async () => {
    const ticket = ++loadGen.current
    try {
      const rows = (await amenities.listAmenities()).filter((row) => row.isActive)
      if (ticket !== loadGen.current) return
      setList(rows)
      const resolvedId = amenityId ?? rows[0]?.id
      if (resolvedId && !amenityId) setAmenityId(resolvedId)
      if (resolvedId) {
        const dayRows = await amenities.listBookings({ amenityId: resolvedId, date: dateKey })
        if (ticket !== loadGen.current) return
        setBooked(dayRows.filter((row) => row.status === 'CONFIRMED'))
      }
      if (!holdSubmitError.current) setError(null)
    } catch (err) {
      if (ticket === loadGen.current) setError(getApiErrorMessage(err))
    } finally {
      if (ticket === loadGen.current) setLoading(false)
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

  const submit = async () => {
    if (!amenityId || !resolvedStart || !resolvedEnd) return
    setSaving(true)
    holdSubmitError.current = false
    setError(null)
    try {
      await amenities.createBooking({
        amenityId,
        startsAt: resolvedStart,
        endsAt: resolvedEnd,
        purpose,
      })
      safeBack()
    } catch (err) {
      holdSubmitError.current = true
      if (
        err instanceof ApiRequestError &&
        (err.code === 'BOOKING_SLOT_CONFLICT' || err.status === 409)
      ) {
        const message = t('amenities.conflict')
        setError(message)
        await refresh()
        setError(message)
      } else {
        setError(getApiErrorMessage(err))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell title={t('amenities.confirmTitle')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
          <Stack gap="control">
            {loading ? <SkeletonList count={3} /> : null}
            <AmenityChipRow
              items={list}
              activeId={amenityId}
              onPick={(id) => {
                holdSubmitError.current = false
                setAmenityId(id)
                setStartAt(undefined)
                setEndAt(undefined)
              }}
            />
            <AmenityDateStrip
              days={days}
              value={dateKey}
              onPick={(key) => {
                holdSubmitError.current = false
                setDateKey(key)
                setStartAt(undefined)
                setEndAt(undefined)
              }}
            />
            {selected ? (
              <AmenitySlotPickers
                amenity={selected}
                slots={slots}
                startAt={resolvedStart}
                endAt={resolvedEnd}
                occupied={occupied}
                onPickStart={(nextStart, nextEnd) => {
                  setStartAt(nextStart)
                  setEndAt(nextEnd)
                }}
                onPickEnd={setEndAt}
              />
            ) : null}
            <PillInput
              accessibilityLabel={t('amenities.purpose')}
              placeholder={t('amenities.purpose')}
              value={purpose}
              onChangeText={setPurpose}
            />
            {error ? (
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
            ) : null}
            <TactileButton
              label={t('amenities.confirmBooking')}
              loading={saving}
              disabled={saving || !resolvedStart || !resolvedEnd}
              onPress={() => void submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  )
}
