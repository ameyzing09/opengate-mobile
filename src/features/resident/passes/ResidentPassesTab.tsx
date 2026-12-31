import { useEffect, useState, type MutableRefObject } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { formatFlatLabel } from '@/core/gate/formatFlatLabel'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { GuestPassCard } from '@/features/resident/passes/GuestPassCard'
import { useResidentPasses } from '@/features/resident/passes/useResidentPasses'
import { useServices } from '@/providers/ServicesProvider'
import type { GuestPass } from '@/core/passes/passSchemas'

type Props = {
  active: boolean
  onCreateOpen: () => void
  onPassCreatedRef: MutableRefObject<((pass: GuestPass) => void) | null>
  onOpenQr: (pass: GuestPass) => void
  onLabels?: (societyName: string, flatLabel: string) => void
}

export function ResidentPassesTab({
  active,
  onCreateOpen,
  onPassCreatedRef,
  onOpenQr,
  onLabels,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { auth, sessionStore, flatDirectory } = useServices()
  const { passes, loading, error, refresh, setPasses } = useResidentPasses(active)
  const [refreshing, setRefreshing] = useState(false)
  const [societyName, setSocietyName] = useState('')
  const [flatLabel, setFlatLabel] = useState('')
  const user = auth.getSessionUser()

  useEffect(() => {
    void sessionStore.loadSocietyConfig().then((cfg) => {
      if (cfg) setSocietyName(cfg.societyName)
    })
    void flatDirectory.listCachedFlats().then((flats) => {
      const flat = flats.find((row) => row.flatId === user?.flatId)
      if (flat) {
        setFlatLabel(formatFlatLabel(flat.wing, flat.flatNumber))
      }
    })
  }, [flatDirectory, sessionStore, user?.flatId])

  useEffect(() => {
    onLabels?.(societyName, flatLabel)
  }, [flatLabel, onLabels, societyName])

  useEffect(() => {
    onPassCreatedRef.current = (pass) => setPasses((prev) => [pass, ...prev])
    return () => {
      onPassCreatedRef.current = null
    }
  }, [onPassCreatedRef, setPasses])

  if (loading) return <SkeletonList count={4} />
  if (error) {
    return (
      <View accessibilityRole="alert" style={styles.center}>
        <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>{error}</Text>
        <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
      </View>
    )
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true)
            void refresh().finally(() => setRefreshing(false))
          }}
        />
      }
      contentContainerStyle={{ gap: tokens.spaceControlGap, paddingBottom: 24 }}
    >
      <TactileButton label={t('passes.createFab')} onPress={onCreateOpen} />
      {passes.length === 0 ? (
        <SurfaceCard>
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>{t('passes.empty')}</Text>
        </SurfaceCard>
      ) : (
        passes.map((pass) => (
          <GuestPassCard
            key={pass.id}
            pass={pass}
            societyName={societyName}
            flatLabel={flatLabel}
            onOpenQr={onOpenQr}
            onRevoked={(updated) =>
              setPasses((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
            }
          />
        ))
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingVertical: 24 },
})