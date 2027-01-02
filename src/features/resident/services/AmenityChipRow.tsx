import { Pressable, Text, View } from 'react-native'
import type { Amenity } from '@/core/amenities/amenitySchemas'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  items: Amenity[]
  activeId?: string
  onPick: (id: string) => void
}

export function AmenityChipRow({ items, activeId, onPick }: Props) {
  const { tokens } = useTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
      {items.map((item) => {
        const selected = item.id === activeId
        return (
          <Pressable
            key={item.id}
            onPress={() => onPick(item.id)}
            style={{
              minHeight: tokens.touchTarget,
              paddingHorizontal: tokens.spaceControlGap,
              justifyContent: 'center',
              borderRadius: tokens.radiusControl,
              borderWidth: 1,
              borderColor: selected ? tokens.accent : tokens.borderSubtle,
              backgroundColor: selected ? tokens.bgElevated : tokens.bgControl,
            }}
          >
            <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>
              {item.name}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
