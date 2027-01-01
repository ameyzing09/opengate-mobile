import { Pressable, ScrollView, Text } from 'react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  days: string[]
  value: string
  onPick: (dateKey: string) => void
}

export function AmenityDateStrip({ days, value, onPick }: Props) {
  const { tokens } = useTheme()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: tokens.spaceChipGap }}>
      {days.map((day) => {
        const selected = day === value
        return (
          <Pressable
            key={day}
            onPress={() => onPick(day)}
            style={{
              minHeight: tokens.touchTarget,
              minWidth: tokens.touchTarget,
              paddingHorizontal: tokens.spaceControlGap,
              justifyContent: 'center',
              borderRadius: tokens.radiusControl,
              borderWidth: 1,
              borderColor: selected ? tokens.accent : tokens.borderSubtle,
            }}
          >
            <Text style={[{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }, tabularNums]}>
              {day.slice(8)}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}
