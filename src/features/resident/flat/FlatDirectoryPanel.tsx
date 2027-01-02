import { useCallback, useEffect, useState } from 'react'
import { ScrollView, Text } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { FlatDirectoryDetail } from '@/core/directory/directorySchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { FlatDirectoryItemCard } from '@/features/resident/flat/FlatDirectoryItemCard'
import { useServices } from '@/providers/ServicesProvider'

export function FlatDirectoryPanel() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { directory } = useServices()
  const [flat, setFlat] = useState<FlatDirectoryDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setFlat(await directory.getMyFlat())
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [directory])

  useFocusEffect(
    useCallback(() => {
      void refresh()
    }, [refresh]),
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const remove = async (kind: 'member' | 'pet' | 'contact', id: string) => {
    if (!flat) return
    setBusyId(id)
    try {
      if (kind === 'member') await directory.deleteMember(flat.id, id)
      if (kind === 'pet') await directory.deletePet(flat.id, id)
      if (kind === 'contact') await directory.deleteEmergencyContact(flat.id, id)
      await refresh()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <SkeletonList count={4} />
  if (error && !flat) {
    return (
      <Stack gap="control">
        <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {error}
        </Text>
        <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
      </Stack>
    )
  }
  if (!flat) return null

  return (
    <ScrollView style={{ flex: 1 }}>
      <Stack gap="section">
        {error ? (
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {error}
          </Text>
        ) : null}
        <SurfaceCard>
          <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}>
            {t('flatKyc.flatLabel', { flat: `${flat.wing}-${flat.flatNumber}` })}
          </Text>
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
            {t(`flatKyc.occupancy.${flat.occupancyStatus}`)}
          </Text>
        </SurfaceCard>
        <Stack gap="control">
          <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
            {t('flatKyc.sectionMembers')}
          </Text>
          {flat.members.length === 0 ? (
            <Text style={{ color: tokens.textMuted }}>{t('flatKyc.emptyMembers')}</Text>
          ) : (
            flat.members.map((item) => (
              <FlatDirectoryItemCard
                key={item.id}
                title={item.fullName}
                badge={t(`flatKyc.relation.${item.relation}`)}
                removing={busyId === item.id}
                onRemove={() => void remove('member', item.id)}
              />
            ))
          )}
          <TactileButton
            variant="ghost"
            label={t('flatKyc.addMember')}
            onPress={() => router.push('/(resident)/flat-directory-form?kind=member')}
          />
        </Stack>
        <Stack gap="control">
          <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
            {t('flatKyc.sectionPets')}
          </Text>
          {flat.pets.length === 0 ? (
            <Text style={{ color: tokens.textMuted }}>{t('flatKyc.emptyPets')}</Text>
          ) : (
            flat.pets.map((item) => (
              <FlatDirectoryItemCard
                key={item.id}
                title={item.name}
                badge={t(`flatKyc.species.${item.species}`)}
                meta={item.vaccinationValidUntil ?? undefined}
                removing={busyId === item.id}
                onRemove={() => void remove('pet', item.id)}
              />
            ))
          )}
          <TactileButton
            variant="ghost"
            label={t('flatKyc.addPet')}
            onPress={() => router.push('/(resident)/flat-directory-form?kind=pet')}
          />
        </Stack>
        <Stack gap="control">
          <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
            {t('flatKyc.sectionContacts')}
          </Text>
          {flat.emergencyContacts.length === 0 ? (
            <Text style={{ color: tokens.textMuted }}>{t('flatKyc.emptyContacts')}</Text>
          ) : (
            flat.emergencyContacts.map((item) => (
              <FlatDirectoryItemCard
                key={item.id}
                title={item.contactName}
                badge={item.relation}
                meta={item.phone}
                removing={busyId === item.id}
                onRemove={() => void remove('contact', item.id)}
              />
            ))
          )}
          <TactileButton
            variant="ghost"
            label={t('flatKyc.addContact')}
            onPress={() => router.push('/(resident)/flat-directory-form?kind=contact')}
          />
        </Stack>
      </Stack>
    </ScrollView>
  )
}
