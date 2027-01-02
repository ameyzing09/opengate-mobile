import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Star } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { PillInput } from '@/design-system/primitives/PillInput'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

const STARS = [1, 2, 3, 4, 5] as const

type Props = {
  ticketId: string
  busy: boolean
  onRated: () => void
}

export function HelpdeskRatingRow({ ticketId, busy, onRated }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { helpdesk } = useServices()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (rating < 1 || saving || busy) return
    setSaving(true)
    setError(null)
    try {
      await helpdesk.rateTicket(ticketId, rating, comment)
      onRated()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Stack gap="control">
      <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>
        {t('helpdesk.ratePrompt')}
      </Text>
      <View style={{ flexDirection: 'row', gap: tokens.spaceChipGap }}>
        {STARS.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={t('helpdesk.starLabel', { count: value })}
            onPress={() => setRating(value)}
            style={{
              minWidth: tokens.touchTarget,
              minHeight: tokens.touchTarget,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Star
              color={value <= rating ? tokens.accent : tokens.textMuted}
              fill={value <= rating ? tokens.accent : 'transparent'}
              size={22}
            />
          </Pressable>
        ))}
      </View>
      <PillInput
        accessibilityLabel={t('helpdesk.rateComment')}
        placeholder={t('helpdesk.rateComment')}
        value={comment}
        onChangeText={setComment}
      />
      {error ? (
        <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {error}
        </Text>
      ) : null}
      <TactileButton
        label={t('helpdesk.submitRating')}
        loading={saving}
        disabled={rating < 1 || saving || busy}
        onPress={() => void submit()}
      />
    </Stack>
  )
}
