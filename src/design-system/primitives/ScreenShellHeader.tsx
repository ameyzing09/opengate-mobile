import { ChevronLeft, UserRound } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'
import { Text, View, type LayoutChangeEvent } from 'react-native'
import { useTranslation } from 'react-i18next'
import { IconTapButton } from '@/design-system/primitives/IconTapButton'
import { screenShellStyles as styles } from '@/design-system/primitives/screenShellStyles'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  title?: string
  onBack?: () => void
  headerAction?: ReactNode
  accountVisible: boolean
  onAccountPress: () => void
}

export function ScreenShellHeader({
  title,
  onBack,
  headerAction,
  accountVisible,
  onAccountPress,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const [headerW, setHeaderW] = useState(0)
  const [leftW, setLeftW] = useState(tokens.touchTarget)
  const [rightW, setRightW] = useState(tokens.touchTarget)
  const lane = tokens.spaceChipGap + tokens.spaceControlGap
  const titleMax =
    headerW > 0 ? Math.max(tokens.touchTarget, headerW - leftW - rightW - lane * 2) : undefined

  const onHeader = (e: LayoutChangeEvent) => setHeaderW(e.nativeEvent.layout.width)
  const onLeft = (e: LayoutChangeEvent) => setLeftW(e.nativeEvent.layout.width)
  const onRight = (e: LayoutChangeEvent) => setRightW(e.nativeEvent.layout.width)

  return (
    <View
      style={[
        styles.headerRow,
        {
          paddingHorizontal: tokens.spaceControlGap,
          paddingVertical: tokens.spaceChipGap,
          minHeight: tokens.touchTarget,
        },
      ]}
      onLayout={onHeader}
    >
      <View onLayout={onLeft} style={styles.headerSide}>
        {onBack ? (
          <IconTapButton accessibilityLabel={t('flatKyc.back')} onPress={onBack}>
            <ChevronLeft size={22} color={tokens.textPrimary} />
          </IconTapButton>
        ) : (
          <View style={{ width: tokens.touchTarget }} />
        )}
      </View>
      {title ? (
        <View pointerEvents="none" style={styles.titleOverlay}>
          <Text
            style={[
              styles.title,
              { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold, maxWidth: titleMax },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>
      ) : null}
      <View
        onLayout={onRight}
        style={[styles.headerEnd, { gap: tokens.spaceChipGap, minWidth: tokens.touchTarget }]}
      >
        {headerAction}
        {accountVisible ? (
          <IconTapButton
            accessibilityLabel={t('account.openMenu')}
            onPress={onAccountPress}
            style={styles.accountBtn}
          >
            <UserRound size={20} color={tokens.textPrimary} />
          </IconTapButton>
        ) : null}
      </View>
    </View>
  )
}
