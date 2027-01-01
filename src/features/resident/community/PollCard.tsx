import { useRef, useState } from 'react'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Poll } from '@/core/polls/pollSchemas'
import { ApiRequestError, getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { Badge } from '@/design-system/primitives/Badge'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { PollOptionRow } from '@/features/resident/community/PollOptionRow'
import { useServices } from '@/providers/ServicesProvider'

type Props = {
  poll: Poll
  conflictMessage: string | null
  onUpdated: (poll: Poll) => void
  onConflict: () => void
}

export function PollCard({ poll, conflictMessage, onUpdated, onConflict }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { polls } = useServices()
  const [error, setError] = useState<string | null>(null)
  const [voting, setVoting] = useState(false)
  const votingRef = useRef(false)
  const locked = poll.myFlatVotedOptionId !== null || poll.isClosed || voting
  const alert = error ?? conflictMessage

  const vote = async (optionId: string) => {
    if (locked || votingRef.current) return
    votingRef.current = true
    setVoting(true)
    setError(null)
    try {
      onUpdated(await polls.vote(poll.id, optionId))
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 409) {
        setError(t('notices.pollConflict'))
        onConflict()
        return
      }
      setError(getApiErrorMessage(err))
    } finally {
      votingRef.current = false
      setVoting(false)
    }
  }

  return (
    <SurfaceCard>
      <Stack gap="control">
        <Badge
          label={poll.isClosed ? t('helpdesk.status.CLOSED') : t('amenities.active')}
          tone={poll.isClosed ? 'neutral' : 'accent'}
        />
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {poll.question}
        </Text>
        {poll.description ? (
          <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>
            {poll.description}
          </Text>
        ) : null}
        <Text style={[{ color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
          {new Date(poll.closesAt).toLocaleString()}
        </Text>
        {alert ? (
          <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
            {alert}
          </Text>
        ) : null}
        {poll.options.map((option) => (
          <PollOptionRow
            key={option.id}
            option={option}
            totalVotes={poll.totalVotes}
            selected={poll.myFlatVotedOptionId === option.id}
            locked={locked}
            onVote={() => void vote(option.id)}
          />
        ))}
      </Stack>
    </SurfaceCard>
  )
}
