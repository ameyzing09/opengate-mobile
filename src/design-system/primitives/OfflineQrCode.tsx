import { useMemo } from 'react'
import { View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import { buildQrMatrix } from '@/core/qrcode/qrMatrix'
import { useTheme } from '@/design-system/ThemeProvider'

type Props = {
  value: string
  size?: number
  accessibilityLabel: string
}

export function OfflineQrCode({ value, size = 160, accessibilityLabel }: Props) {
  const { tokens } = useTheme()
  const matrix = useMemo(() => buildQrMatrix(value), [value])
  if (!matrix) {
    return <View accessibilityLabel={accessibilityLabel} style={{ width: size, height: size }} />
  }
  const modules = matrix.length
  const moduleSize = size / modules

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{
        width: size,
        height: size,
        backgroundColor: tokens.bgElevated,
        borderRadius: tokens.radiusCard,
        overflow: 'hidden',
      }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} fill={tokens.bgElevated} />
        {matrix.map((row, y) =>
          row.map((dark, x) =>
            dark ? (
              <Rect
                key={`${x}-${y}`}
                x={x * moduleSize}
                y={y * moduleSize}
                width={moduleSize}
                height={moduleSize}
                fill={tokens.textPrimary}
              />
            ) : null,
          ),
        )}
      </Svg>
    </View>
  )
}