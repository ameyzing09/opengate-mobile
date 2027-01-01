import { useCallback, useEffect, useState } from 'react'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Vehicle } from '@/core/vehicles/vehicleSchemas'
import { formatFlatLabel } from '@/core/gate/formatFlatLabel'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { Badge } from '@/design-system/primitives/Badge'
import { PillInput } from '@/design-system/primitives/PillInput'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useDebouncedValue } from '@/features/guard/tools/useDebouncedValue'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { useServices } from '@/providers/ServicesProvider'

export function GuardVehicleLookupPanel() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { vehicles } = useServices()
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query, 320)
  const [hits, setHits] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)

  const runSearch = useCallback(
    async (q: string) => {
      const trimmed = q.trim()
      if (trimmed.length < 2) {
        setHits([])
        setSearched(false)
        setError(null)
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const rows = await vehicles.search(trimmed)
        setHits(rows)
        setError(null)
        setSearched(true)
      } catch (err) {
        setError(getApiErrorMessage(err))
        setHits([])
      } finally {
        setLoading(false)
      }
    },
    [vehicles],
  )

  useEffect(() => {
    void runSearch(debounced)
  }, [debounced, runSearch])

  return (
    <Stack gap="control">
      <SurfaceCard style={{ overflow: 'visible' }}>
        <PillInput
          accessibilityLabel={t('vehicles.searchLabel')}
          value={query}
          onChangeText={(v) => setQuery(v.toUpperCase())}
          placeholder={t('vehicles.searchPlaceholder')}
          autoCapitalize="characters"
        />
      </SurfaceCard>
      {loading ? <SkeletonList count={2} /> : null}
      {error ? (
        <Stack gap="chip">
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {error}
          </Text>
          <TactileButton label={t('ux.retry')} onPress={() => void runSearch(query)} />
        </Stack>
      ) : null}
      {searched && hits.length === 0 && !loading ? (
        <SurfaceCard>
          <Text style={{ color: tokens.textMuted }}>{t('vehicles.searchEmpty')}</Text>
        </SurfaceCard>
      ) : null}
      {hits.map((row) => (
        <SurfaceCard key={row.id}>
          <Stack gap="chip">
            <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold, color: tokens.textPrimary }]}>
              {row.displayPlate}
            </Text>
            <Text style={{ color: tokens.textMuted }}>{t(`vehicles.type.${row.vehicleType}`)}</Text>
            {row.makeModel ? <Text style={{ color: tokens.textMuted }}>{row.makeModel}</Text> : null}
            {row.stickerNumber ? (
              <Badge label={t('vehicles.sticker', { number: row.stickerNumber })} tone="accent" />
            ) : null}
            {row.wing && row.flatNumber ? (
              <Text style={[tabularNums, { fontFamily: fontFamilies.semiBold, color: tokens.textPrimary }]}>
                {formatFlatLabel(row.wing, row.flatNumber)}
              </Text>
            ) : null}
          </Stack>
        </SurfaceCard>
      ))}
    </Stack>
  )
}
