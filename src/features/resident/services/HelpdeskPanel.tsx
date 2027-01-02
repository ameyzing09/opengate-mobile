import { useCallback, useEffect, useState } from 'react'
import { Text } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { HelpdeskPhotoKind, HelpdeskTicket } from '@/core/helpdesk/helpdeskSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { HelpdeskPhotoModal } from '@/features/resident/services/HelpdeskPhotoModal'
import { HelpdeskTicketCard } from '@/features/resident/services/HelpdeskTicketCard'
import { useServices } from '@/providers/ServicesProvider'

export function HelpdeskPanel() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { helpdesk } = useServices()
  const [items, setItems] = useState<HelpdeskTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [photo, setPhoto] = useState<{ ticketId: string; kind: HelpdeskPhotoKind } | null>(null)
  const loadPhoto = useCallback(
    (id: string, kind: HelpdeskPhotoKind) => helpdesk.fetchPhotoUri(id, kind),
    [helpdesk],
  )
  const evictPhoto = useCallback(
    (id: string, kind: HelpdeskPhotoKind) => helpdesk.evictPhoto(id, kind),
    [helpdesk],
  )

  const refresh = useCallback(async () => {
    try {
      setItems(await helpdesk.listTickets())
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [helpdesk])

  useFocusEffect(
    useCallback(() => {
      void refresh()
    }, [refresh]),
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const cancel = async (ticketId: string) => {
    setBusyId(ticketId)
    try {
      await helpdesk.cancelTicket(ticketId)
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
        label={t('helpdesk.raiseCta')}
        onPress={() => router.push('/(resident)/raise-ticket')}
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
      {!loading && !error && items.length === 0 ? (
        <SurfaceCard>
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
            {t('helpdesk.empty')}
          </Text>
        </SurfaceCard>
      ) : null}
      {items.map((ticket) => (
        <HelpdeskTicketCard
          key={ticket.id}
          ticket={ticket}
          busy={busyId === ticket.id}
          onCancel={() => void cancel(ticket.id)}
          onRated={() => void refresh()}
          onOpenPhoto={(kind) => setPhoto({ ticketId: ticket.id, kind })}
        />
      ))}
      <HelpdeskPhotoModal
        open={Boolean(photo)}
        ticketId={photo?.ticketId ?? null}
        kind={photo?.kind ?? null}
        onClose={() => setPhoto(null)}
        loadPhoto={loadPhoto}
        evictPhoto={evictPhoto}
      />
    </Stack>
  )
}
