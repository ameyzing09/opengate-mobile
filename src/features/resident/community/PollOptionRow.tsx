import { Pressable, Text, View } from 'react-native'
import { useEffect } from 'react'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import type { PollOption } from '@/core/polls/pollSchemas'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  option: PollOption
  totalVotes: number
  selected: boolean
  locked: boolean
  onVote: () => void
}

export function PollOptionRow({ option, totalVotes, selected, locked, onVote }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const reduceMotion = useReducedMotion()
  const pct = totalVotes > 0 ? option.voteCount / totalVotes : 0
  const progress = useSharedValue(reduceMotion ? pct : 0)

  useEffect(() => {
    progress.value = reduceMotion ? pct : withTiming(pct, { duration: 280 })
  }, [pct, progress, reduceMotion])

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }))

  return (
    <Pressable
      accessibilityRole="button"
      disabled={locked}
      onPress={onVote}
      style={{
        minHeight: tokens.touchTarget,
        borderRadius: tokens.radiusCard,
        borderWidth: 1,
        borderColor: selected ? tokens.accent : tokens.borderSubtle,
        overflow: 'hidden',
        justifyContent: 'center',
        paddingHorizontal: tokens.spaceControlGap,
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '100%',
            backgroundColor: tokens.bgElevated,
            transformOrigin: 'left',
          },
          barStyle,
        ]}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.spaceChipGap }}>
        <Text style={{ flex: 1, color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>
          {option.label}
        </Text>
        {selected ? <AnimatedCheck visible strokeColor={tokens.accent} /> : null}
        <Text style={[{ color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
          {`${Math.round(pct * 100)}% · ${t('notices.pollVotes', { votes: option.voteCount })}`}
        </Text>
      </View>
    </Pressable>
  )
}
