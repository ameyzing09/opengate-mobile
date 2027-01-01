import { useCallback, useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Vehicle, VehicleType } from '@/core/vehicles/vehicleSchemas'
import { ApiRequestError, getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { MyFlatVehicleCard } from '@/features/resident/MyFlatVehicleCard'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

const TYPES: VehicleType[] = ['TWO_WHEELER', 'FOUR_WHEELER', 'EV', 'OTHER']

export function MyFlatVehiclesScreen() {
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
    void refresh()
  }, [refresh])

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
    <ScreenShell title={t('vehicles.myFlat')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: tokens.spaceSectionGap }}>
          <Stack gap="section">
            {loading ? <SkeletonList count={3} /> : null}
            {error ? (
              <>
                <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                  {error}
                </Text>
                <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
              </>
            ) : null}
            {!loading && rows.length === 0 ? (
              <SurfaceCard>
                <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
                  {t('vehicles.myFlatEmpty')}
                </Text>
              </SurfaceCard>
            ) : null}
            {rows.map((vehicle) => (
              <MyFlatVehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                removing={removingId === vehicle.id}
                onRemove={() => void removeVehicle(vehicle.id)}
              />
            ))}
            {!loading ? (
            <SurfaceCard>
              <Stack gap="control">
                <PillInput
                  accessibilityLabel={t('vehicles.plateLabel')}
                  placeholder={t('vehicles.searchPlaceholder')}
                  value={plate}
                  onChangeText={(v) => setPlate(v.toUpperCase())}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
                  {TYPES.map((type) => (
                    <TactileButton
                      key={type}
                      variant={vehicleType === type ? 'primary' : 'ghost'}
                      label={t(`vehicles.type.${type}`)}
                      onPress={() => setVehicleType(type)}
                    />
                  ))}
                </View>
                <PillInput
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
                <TactileButton
                  label={t('vehicles.addAction')}
                  loading={saving}
                  disabled={plate.trim().length < 4 || saving}
                  onPress={() => void addVehicle()}
                />
              </Stack>
            </SurfaceCard>
            ) : null}
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  )
}
