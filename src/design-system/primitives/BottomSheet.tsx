import GorhomBottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetScrollView,
  BottomSheetView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackdropProps,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet'
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { Keyboard, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomSheetHeader } from '@/design-system/primitives/BottomSheetHeader'
import { bottomSheetChromeStyles as styles } from '@/design-system/primitives/bottomSheetChrome'
import { useSheetKeyboardOpen } from '@/design-system/primitives/useSheetKeyboardOpen'
import { useTheme } from '@/design-system/ThemeProvider'
import { SPRINGS } from '@/design-system/motion'

type Props = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  headerAppend?: ReactNode
  closeAccessibilityLabel: string
  scrollable?: boolean
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  footer,
  headerAppend,
  closeAccessibilityLabel,
  scrollable = false,
}: Props) {
  const sheetRef = useRef<BottomSheetMethods>(null)
  const openRef = useRef(open)
  const keyboardOpen = useSheetKeyboardOpen()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { height: windowHeight } = useWindowDimensions()
  const animationConfigs = useBottomSheetSpringConfigs(SPRINGS.sheet)
  const maxDynamicContentSize = windowHeight - insets.top - tokens.spaceSectionGap
  const bottomPad = Math.max(tokens.spaceSectionGap, insets.bottom)

  useEffect(() => {
    openRef.current = open
  }, [open])
  useEffect(() => {
    if (open) sheetRef.current?.expand()
    else sheetRef.current?.close()
  }, [open])

  const handleChange = useCallback((index: number) => {
    if (index < 0 && openRef.current) onClose()
  }, [onClose])

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.45}
        pressBehavior={keyboardOpen ? 'none' : 'close'}
        onPress={() => {
          if (keyboardOpen) Keyboard.dismiss()
        }}
      />
    ),
    [keyboardOpen],
  )

  const footerNode = (padBottom: number) =>
    footer ? (
      <View style={[styles.footer, { borderTopColor: tokens.borderSubtle, paddingBottom: padBottom }]}>
        {footer}
      </View>
    ) : null

  const renderPinnedFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props}>{footerNode(bottomPad)}</BottomSheetFooter>
    ),
    [bottomPad, footer, tokens.borderSubtle],
  )

  const header = (
    <BottomSheetHeader
      title={title}
      closeAccessibilityLabel={closeAccessibilityLabel}
      onRequestClose={() => sheetRef.current?.close()}
      borderSubtle={tokens.borderSubtle}
      textPrimary={tokens.textPrimary}
      headerAppend={headerAppend}
    />
  )

  return (
    <GorhomBottomSheet
      ref={sheetRef}
      index={-1}
      enableDynamicSizing
      maxDynamicContentSize={maxDynamicContentSize}
      topInset={insets.top}
      enablePanDownToClose
      animationConfigs={animationConfigs}
      onChange={handleChange}
      backdropComponent={renderBackdrop}
      backgroundStyle={{
        backgroundColor: tokens.bgSheet,
        borderTopLeftRadius: tokens.radiusSheet,
        borderTopRightRadius: tokens.radiusSheet,
      }}
      handleIndicatorStyle={{ backgroundColor: tokens.borderSubtle }}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      style={styles.sheetLayer}
      footerComponent={scrollable && footer ? renderPinnedFooter : undefined}
    >
      {scrollable ? (
        <>
          {header}
          <BottomSheetScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.scrollBody, { paddingBottom: tokens.spaceControlGap }]}
          >
            {children}
          </BottomSheetScrollView>
        </>
      ) : (
        <BottomSheetView style={{ paddingBottom: bottomPad }}>
          {header}
          <View style={styles.bodyPad}>{children}</View>
          {footerNode(bottomPad)}
        </BottomSheetView>
      )}
    </GorhomBottomSheet>
  )
}