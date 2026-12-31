import { useEffect } from 'react'
import Svg, { Circle } from 'react-native-svg'
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { TIMING } from '@/design-system/motion'
import { useTheme } from '@/design-system/ThemeProvider'
import { Easing } from 'react-native-reanimated'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

type Props = {
  progress: number
  size?: number
  strokeWidth?: number
}

export function ProgressRing({ progress, size = 56, strokeWidth = 5 }: Props) {
  const { tokens } = useTheme()
  const clamped = Math.min(1, Math.max(0, progress))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const animated = useSharedValue(0)

  useEffect(() => {
    animated.value = withTiming(clamped, {
      duration: TIMING.reveal.duration,
      easing: Easing.bezier(
        TIMING.reveal.bezier[0],
        TIMING.reveal.bezier[1],
        TIMING.reveal.bezier[2],
        TIMING.reveal.bezier[3],
      ),
    })
  }, [clamped, animated])

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value),
  }))

  return (
    <Svg width={size} height={size}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={tokens.borderSubtle}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <AnimatedCircle
        animatedProps={animatedProps}
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={tokens.accent}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeLinecap="round"
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  )
}