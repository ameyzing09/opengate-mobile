import { useCallback, useEffect, useRef, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { Svg } from 'react-native-svg'
import type { CreatedFamilyInvite, FamilyInvite } from '@/core/api/onboardingSchemas'
import {
  FAMILY_INVITE_MAX_USES_DEFAULT,
  FAMILY_INVITE_MAX_USES_MAX,
  FAMILY_INVITE_MAX_USES_MIN,
} from '@/core/api/onboardingSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { OfflineQrCode } from '@/design-system/primitives/OfflineQrCode'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { FamilyInviteQrModal } from '@/features/resident/flat/FamilyInviteQrModal'
import { shareFamilyInvite } from '@/features/resident/flat/shareFamilyInvite'
import { useServices } from '@/providers/ServicesProvider'

const USE_OPTIONS = Array.from(
  { length: FAMILY_INVITE_MAX_USES_MAX - FAMILY_INVITE_MAX_USES_MIN + 1 },
  (_, index) => FAMILY_INVITE_MAX_USES_MIN + index,
)

export function FamilyInvitePanel() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { familyInvites } = useServices()
  const exportRef = useRef<Svg>(null)
  const savingRef = useRef(false)
  const [rows, setRows] = useState<FamilyInvite[]>([])
  const [created, setCreated] = useState<CreatedFamilyInvite | null>(null)
  const [maxUses, setMaxUses] = useState(FAMILY_INVITE_MAX_USES_DEFAULT)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enlarge, setEnlarge] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const list = await familyInvites.list()
      setRows(list.filter((row) => !row.revokedAt))
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [familyInvites])

  useFocusEffect(useCallback(() => { void refresh() }, [refresh]))
  useEffect(() => { void refresh() }, [refresh])

  const generate = async () => {
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setError(null)
    try {
      setCreated(await familyInvites.create(maxUses))
      await refresh()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const revoke = async (inviteId: string) => {
    setBusyId(inviteId)
    try {
      await familyInvites.revoke(inviteId)
      if (created?.id === inviteId) setCreated(null)
      await refresh()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <SkeletonList count={3} />

  return (
    <ScrollView style={{ flex: 1 }}>
      <Stack gap="section">
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
          {t('mobile.familyInvite.explain')}
        </Text>
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>
          {t('mobile.familyInvite.maxUses')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
          {USE_OPTIONS.map((value) => (
            <TactileButton
              key={String(value)}
              variant={maxUses === value ? 'primary' : 'ghost'}
              label={String(value)}
              onPress={() => setMaxUses(value)}
            />
          ))}
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {error}
          </Text>
        ) : null}
        <TactileButton
          label={t('mobile.familyInvite.generate')}
          loading={saving}
          disabled={saving}
          onPress={() => void generate()}
        />
        {created ? (
          <SurfaceCard>
            <Stack gap="control">
              <Text style={{ color: tokens.textMuted }}>{t('mobile.familyInvite.rawCode')}</Text>
              <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold, fontSize: 24 }]}>
                {created.rawCode}
              </Text>
              <View style={{ alignItems: 'center' }}>
                <OfflineQrCode
                  value={created.familyQrPayload}
                  size={tokens.touchTarget * 4}
                  accessibilityLabel={t('mobile.familyInvite.qrLabel')}
                  onPress={() => setEnlarge(true)}
                  svgRef={exportRef}
                />
              </View>
              <TactileButton
                variant="ghost"
                label={t('mobile.familyInvite.share')}
                onPress={() =>
                  void shareFamilyInvite({
                    inviteId: created.id,
                    title: t('mobile.familyInvite.share'),
                    message: t('mobile.familyInvite.shareBody', { code: created.rawCode }),
                    dialogTitle: t('mobile.familyInvite.share'),
                    svgRef: exportRef.current,
                  })
                }
              />
            </Stack>
          </SurfaceCard>
        ) : null}
        {rows.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('mobile.familyInvite.empty')}</Text>
        ) : (
          rows.map((invite) => (
            <SurfaceCard key={invite.id}>
              <Stack gap="chip">
                <Text style={[tabularNums, { color: tokens.textPrimary, fontFamily: fontFamilies.medium }]}>
                  {t('mobile.familyInvite.uses', { used: invite.usesCount, max: invite.maxUses })}
                </Text>
                <Text style={[tabularNums, { color: tokens.textMuted }]}>
                  {t('mobile.familyInvite.expires', { when: new Date(invite.expiresAt).toLocaleString() })}
                </Text>
                <ConfirmTapButton
                  label={t('mobile.familyInvite.revoke')}
                  confirmLabel={t('mobile.familyInvite.confirmRevoke')}
                  loading={busyId === invite.id}
                  onConfirm={() => void revoke(invite.id)}
                />
              </Stack>
            </SurfaceCard>
          ))
        )}
      </Stack>
      <FamilyInviteQrModal
        open={enlarge}
        payload={created?.familyQrPayload ?? null}
        rawCode={created?.rawCode ?? null}
        onClose={() => setEnlarge(false)}
      />
    </ScrollView>
  )
}
