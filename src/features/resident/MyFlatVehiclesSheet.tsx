import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Vehicle, VehicleType } from '@/core/vehicles/vehicleSchemas'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { BottomSheetPillInput } from '@/design-system/primitives/BottomSheetPillInput'
import { Badge } from '@/design-system/primitives/Badge'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

const TYPES: VehicleType[] = ['TWO_WHEELER', 'FOUR_WHEELER', 'EV', 'OTHER']

type Props = { open: boolean; onClose: () => void }

export function MyFlatVehiclesSheet({ open, onClose }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { vehicles } = useServices()
  const [rows, setRows] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [plate, setPlate] = useState('')
  const [vehicleType, setVehicleType] = useState<VehicleType>('FOUR_WHEELER')
  const [makeModel, setMakeModel] = useState('')
  const [saving, setSaving] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const list = await vehicles.listMyFlat()
      setRows(list)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [vehicles])

  useEffect(() => {
    if (open) void refresh()
  }, [open, refresh])

  const addVehicle = async () => {
    setSaving(true)
    setAddError(null)
    try {
      const created = await vehicles.create({
        plateNumber: plate.trim().toUpperCase(),
        vehicleType,
        makeModel: makeModel.trim() || undefined,
      })
      setRows((prev) => [...prev, created])
      setPlate('')
      setMakeModel('')
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 409) {
        setAddError(t('mobile.vehicles.duplicatePlate'))
      } else {
        setAddError(getApiErrorMessage(err))
      }
    } finally {
      setSaving(false)
    }
  }

  const removeVehicle = async (vehicleId: string) => {
    setRemovingId(vehicleId)
    try {
      await vehicles.remove(vehicleId)
      setRows((prev) => prev.filter((row) => row.id !== vehicleId))
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <BottomSheet
      open={open}
      scrollable
      title={t('vehicles.myFlatTitle')}
      onClose={onClose}
      closeAccessibilityLabel={t('a11y.close')}
      footer={
        <TactileButton
          label={t('vehicles.addAction')}
          loading={saving}
          disabled={plate.trim().length < 4 || saving}
          onPress={() => void addVehicle()}
        />
      }
    >
      {loading ? (
        <Text style={{ color: tokens.textMuted }}>{t('app.loading')}</Text>
      ) : (
        <View style={{ gap: tokens.spaceControlGap }}>
          {error ? (
            <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
              {error}
            </Text>
          ) : null}
          {rows.length === 0 ? (
            <Text style={{ color: tokens.textMuted }}>{t('vehicles.myFlatEmpty')}</Text>
          ) : (
            rows.map((row) => (
              <View key={row.id} style={[styles.card, { borderColor: tokens.borderSubtle }]}>
                <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold, color: tokens.textPrimary }]}>
                  {row.displayPlate}
                </Text>
                <Text style={{ color: tokens.textMuted }}>{t(`vehicles.type.${row.vehicleType}`)}</Text>
                {row.makeModel ? <Text style={{ color: tokens.textMuted }}>{row.makeModel}</Text> : null}
                {row.stickerNumber ? (
                  <Badge label={t('vehicles.sticker', { number: row.stickerNumber })} tone="accent" />
                ) : null}
                <ConfirmTapButton
                  label={t('vehicles.remove')}
                  confirmLabel={t('flatKyc.confirmDelete')}
                  loading={removingId === row.id}
                  onConfirm={() => void removeVehicle(row.id)}
                />
              </View>
            ))
          )}
          <BottomSheetPillInput
            accessibilityLabel={t('vehicles.plateLabel')}
            placeholder={t('vehicles.searchPlaceholder')}
            value={plate}
            onChangeText={(v) => setPlate(v.toUpperCase())}
          />
          <View style={styles.chips}>
            {TYPES.map((type) => (
              <TactileButton
                key={type}
                variant={vehicleType === type ? 'primary' : 'ghost'}
                label={t(`vehicles.type.${type}`)}
                onPress={() => setVehicleType(type)}
              />
            ))}
          </View>
          <BottomSheetPillInput
            accessibilityLabel={t('mobile.vehicles.makeModel')}
            placeholder={t('mobile.vehicles.makeModelOptional')}
            value={makeModel}
            onChangeText={setMakeModel}
          />
          {addError ? (
            <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
              {addError}
            </Text>
          ) : null}
        </View>
      )}
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})