import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { HelpdeskPhotoKind, HelpdeskStatus, HelpdeskTicket } from '@/core/helpdesk/helpdeskSchemas'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { HelpdeskRatingRow } from '@/features/resident/services/HelpdeskRatingRow'

const STATUS_TONE: Record<HelpdeskStatus, BadgeTone> = {
  OPEN: 'accent',
  IN_PROGRESS: 'warning',
  ESCALATED: 'danger',
  RESOLVED: 'success',
  CLOSED: 'success',
  CANCELLED: 'neutral',
}

type Props = {
  ticket: HelpdeskTicket
  busy: boolean
  onCancel: () => void
  onRated: () => void
  onOpenPhoto: (kind: HelpdeskPhotoKind) => void
}

export function HelpdeskTicketCard({ ticket, busy, onCancel, onRated, onOpenPhoto }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <SurfaceCard>
      <Stack gap="control">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
          <Badge label={t(`helpdesk.status.${ticket.status}`)} tone={STATUS_TONE[ticket.status]} />
          <Badge label={t(`helpdesk.priority.${ticket.priority}`)} tone="neutral" />
          <Badge label={t(`helpdesk.category.${ticket.category}`)} tone="neutral" />
        </View>
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {ticket.title}
        </Text>
        <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
          {ticket.description}
        </Text>
        <Text style={[{ color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
          {`${ticket.ticketNumber} · ${new Date(ticket.createdAt).toLocaleString()}`}
        </Text>
        {ticket.hasIssuePhoto ? (
          <TactileButton
            variant="ghost"
            label={t('helpdesk.photoIssue')}
            onPress={() => onOpenPhoto('issue')}
          />
        ) : null}
        {ticket.hasResolutionPhoto ? (
          <TactileButton
            variant="ghost"
            label={t('helpdesk.photoProof')}
            onPress={() => onOpenPhoto('resolution')}
          />
        ) : null}
        {ticket.resolutionNote ? (
          <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.regular }}>
            {`${t('helpdesk.resolutionNote')}: ${ticket.resolutionNote}`}
          </Text>
        ) : null}
        {ticket.status === 'OPEN' ? (
          <ConfirmTapButton
            label={t('helpdesk.cancelTicket')}
            confirmLabel={t('helpdesk.confirmCancel')}
            loading={busy}
            onConfirm={onCancel}
          />
        ) : null}
        {ticket.status === 'RESOLVED' && ticket.rating === null ? (
          <HelpdeskRatingRow ticketId={ticket.id} busy={busy} onRated={onRated} />
        ) : null}
      </Stack>
    </SurfaceCard>
  )
}
