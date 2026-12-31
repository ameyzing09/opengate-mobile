import { useEffect } from 'react'
import Svg, { Path } from 'react-native-svg'
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { SPRINGS } from '@/design-system/motion'
import { useTheme } from '@/design-system/ThemeProvider'

const AnimatedPath = Animated.createAnimatedComponent(Path)

type Props = { size?: number; visible?: boolean; strokeColor?: string }

const CHECK = 'M 5 12 L 10 17 L 19 7'

export function AnimatedCheck({ size = 22, visible = true, strokeColor }: Props) {
  const { tokens } = useTheme()
  const stroke = strokeColor ?? tokens.textOnAccent
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = withSpring(visible ? 1 : 0, SPRINGS.checkDraw)
  }, [visible, progress])

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: 24 * (1 - progress.value),
  }))

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <AnimatedPath
        animatedProps={animatedProps}
        d={CHECK}
        fill="none"
        stroke={stroke}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={24}
      />
    </Svg>
  )
}