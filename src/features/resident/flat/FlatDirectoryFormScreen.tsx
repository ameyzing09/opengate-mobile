import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { MemberRelation, PetSpecies } from '@/core/directory/directorySchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { isIsoDate } from '@/core/http/isoDate'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

const RELATIONS: MemberRelation[] = ['OWNER', 'CO_OWNER', 'SPOUSE', 'CHILD', 'PARENT', 'TENANT', 'OTHER']
const SPECIES: PetSpecies[] = ['DOG', 'CAT', 'BIRD', 'OTHER']

type Kind = 'member' | 'pet' | 'contact'

function parseKind(raw: string | string[] | undefined): Kind {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === 'pet' || value === 'contact') return value
  return 'member'
}

export function FlatDirectoryFormScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { directory } = useServices()
  const kind = parseKind(useLocalSearchParams<{ kind?: string }>().kind)
  const [name, setName] = useState('')
  const [relation, setRelation] = useState<MemberRelation>('SPOUSE')
  const [species, setSpecies] = useState<PetSpecies>('DOG')
  const [extra, setExtra] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const title =
    kind === 'pet' ? t('flatKyc.addPetTitle') : kind === 'contact' ? t('flatKyc.addContactTitle') : t('flatKyc.addMemberTitle')

  const submit = async () => {
    if (kind === 'pet' && phone.trim().length > 0 && !isIsoDate(phone.trim())) {
      setError(t('mobile.flatKyc.invalidVaccinationDate'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      const flat = await directory.getMyFlat()
      if (kind === 'member') {
        await directory.addMember(flat.id, { fullName: name, relation, phone })
      } else if (kind === 'pet') {
        await directory.addPet(flat.id, {
          name,
          species,
          breed: extra,
          vaccinationValidUntil: phone,
        })
      } else {
        await directory.addEmergencyContact(flat.id, {
          contactName: name,
          relation: extra,
          phone,
        })
      }
      safeBack()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell title={title} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          <Stack gap="control">
            <PillInput
              accessibilityLabel={kind === 'pet' ? t('flatKyc.petName') : kind === 'contact' ? t('flatKyc.contactName') : t('flatKyc.memberName')}
              placeholder={kind === 'pet' ? t('flatKyc.petName') : kind === 'contact' ? t('flatKyc.contactName') : t('flatKyc.memberName')}
              value={name}
              onChangeText={setName}
            />
            {kind === 'member' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
                {RELATIONS.map((value) => (
                  <TactileButton
                    key={value}
                    variant={relation === value ? 'primary' : 'ghost'}
                    label={t(`flatKyc.relation.${value}`)}
                    onPress={() => setRelation(value)}
                  />
                ))}
              </View>
            ) : null}
            {kind === 'pet' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
                {SPECIES.map((value) => (
                  <TactileButton
                    key={value}
                    variant={species === value ? 'primary' : 'ghost'}
                    label={t(`flatKyc.species.${value}`)}
                    onPress={() => setSpecies(value)}
                  />
                ))}
              </View>
            ) : null}
            {kind !== 'member' ? (
              <PillInput
                accessibilityLabel={kind === 'pet' ? t('flatKyc.petBreed') : t('flatKyc.contactRelation')}
                placeholder={kind === 'pet' ? t('flatKyc.petBreed') : t('flatKyc.contactRelation')}
                value={extra}
                onChangeText={setExtra}
              />
            ) : null}
            <PillInput
              accessibilityLabel={kind === 'pet' ? t('flatKyc.petVaccination') : kind === 'contact' ? t('flatKyc.contactPhone') : t('flatKyc.memberPhone')}
              placeholder={kind === 'pet' ? t('flatKyc.petVaccination') : kind === 'contact' ? t('flatKyc.contactPhone') : t('flatKyc.memberPhone')}
              value={phone}
              onChangeText={setPhone}
            />
            {error ? (
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
            ) : null}
            <TactileButton
              label={t('flatKyc.save')}
              loading={saving}
              disabled={saving || name.trim().length === 0 || (kind === 'contact' && (extra.trim().length === 0 || phone.trim().length === 0))}
              onPress={() => void submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  )
}
