import { View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { ChevronRight, Loader } from 'lucide-react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { slideToSubmitStyles as styles } from '@/design-system/primitives/slideToSubmitStyles'
import { useSlideToSubmitMotion } from '@/design-system/primitives/useSlideToSubmitMotion'

type Tone = 'accent' | 'danger'

type Props = {
  label: string
  tone?: Tone
  loading?: boolean
  disabled?: boolean
  succeeded?: boolean
  requireSlide?: boolean
  resetKey?: string | number
  onTrigger?: () => void
}

export function SlideToSubmitButton({
  label,
  tone = 'accent',
  loading = false,
  disabled = false,
  succeeded = false,
  requireSlide = false,
  resetKey = 0,
  onTrigger,
}: Props) {
  const { tokens } = useTheme()
  const puckToneColor = tone === 'accent' ? tokens.accent : tokens.danger
  const trackColor = puckToneColor
  const { puckStyle, labelStyle, composedGesture, onLayout } = useSlideToSubmitMotion({
    disabled,
    loading,
    succeeded,
    requireSlide,
    resetKey,
    onTrigger,
  })

  return (
    <View
      testID="slide-submit-track"
      onLayout={onLayout}
      style={[styles.track, { backgroundColor: trackColor, opacity: disabled ? 0.5 : 1 }]}
    >
      <Animated.Text
        style={[
          styles.label,
          labelStyle,
          { color: tokens.textOnAccent, fontFamily: fontFamilies.semiBold },
        ]}
      >
        {label}
      </Animated.Text>
      <View style={styles.chevrons} pointerEvents="none">
        <ChevronRight color={tokens.textOnAccent} size={16} opacity={0.5} />
        <ChevronRight color={tokens.textOnAccent} size={16} opacity={0.7} />
      </View>
      <GestureDetector gesture={composedGesture}>
        <Animated.View
          style={[styles.puck, puckStyle, { backgroundColor: tokens.bgSurfaceSolid }]}
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          {loading ? (
            <Loader color={puckToneColor} size={20} />
          ) : succeeded ? (
            <AnimatedCheck visible strokeColor={puckToneColor} />
          ) : (
            <ChevronRight color={puckToneColor} size={22} />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  )
}