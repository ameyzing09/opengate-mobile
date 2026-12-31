import { useMemo, type Ref } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import { buildQrMatrix } from '@/core/qrcode/qrMatrix'
import { hapticSelection } from '@/design-system/motion'
import { lightTheme } from '@/design-system/tokens'
import { useTheme } from '@/design-system/ThemeProvider'

export const QUIET_MODULES = 4

type SvgHandle = Svg

type Props = {
  value: string
  size?: number
  accessibilityLabel: string
  onPress?: () => void
  svgRef?: Ref<SvgHandle>
}

export function OfflineQrCode({
  value,
  size = 160,
  accessibilityLabel,
  onPress,
  svgRef,
}: Props) {
  const { tokens } = useTheme()
  const matrix = useMemo(() => buildQrMatrix(value), [value])
  const frame = {
    width: size,
    height: size,
    backgroundColor: lightTheme.bgSurfaceSolid,
    borderRadius: tokens.spaceControlGap,
    borderWidth: 1,
    borderColor: tokens.borderSubtle,
    overflow: 'hidden' as const,
  }

  if (!matrix) {
    return <View accessibilityLabel={accessibilityLabel} style={frame} />
  }

  const modules = matrix.length
  const totalModules = modules + QUIET_MODULES * 2
  const moduleSize = size / totalModules
  const quiet = QUIET_MODULES * moduleSize

  const svg = (
    <View accessible={!onPress} accessibilityLabel={onPress ? undefined : accessibilityLabel} style={frame}>
      <Svg ref={svgRef} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} fill={lightTheme.bgSurfaceSolid} />
        {matrix.map((row, y) =>
          row.map((dark, x) =>
            dark ? (
              <Rect
                key={`${x}-${y}`}
                x={quiet + x * moduleSize}
                y={quiet + y * moduleSize}
                width={moduleSize}
                height={moduleSize}
                fill={lightTheme.textPrimary}
              />
            ) : null,
          ),
        )}
      </Svg>
    </View>
  )

  if (!onPress) return svg

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        void hapticSelection()
        onPress()
      }}
    >
      {svg}
    </Pressable>
  )
}
