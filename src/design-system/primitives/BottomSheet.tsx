import GorhomBottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  BottomSheetView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet'
import { useCallback, useMemo, type ReactNode } from 'react'
import { Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomSheetHeader } from '@/design-system/primitives/BottomSheetHeader'
import { bottomSheetChromeStyles as styles } from '@/design-system/primitives/bottomSheetChrome'
import { SHEET_SCROLL_DETENT_RATIO, useBottomSheetMount } from '@/design-system/primitives/useBottomSheetMount'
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
  open, title, onClose, children, footer, headerAppend, closeAccessibilityLabel, scrollable = false,
}: Props) {
  const { sheetRef, mounted, closing, instanceKey, generationRef, requestClose, finishClose } = useBottomSheetMount(open, onClose)
  const sheetGen = generationRef.current
  const keyboardOpen = useSheetKeyboardOpen()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { height: windowHeight } = useWindowDimensions()
  const animationConfigs = useBottomSheetSpringConfigs(SPRINGS.sheet)
  const maxDynamicContentSize = windowHeight - insets.top - tokens.spaceSectionGap
  const bottomPad = Math.max(tokens.spaceSectionGap, insets.bottom)
  const snapPoints = useMemo(
    () => [Math.round((windowHeight - insets.top) * SHEET_SCROLL_DETENT_RATIO)],
    [windowHeight, insets.top],
  )

  const handleChange = useCallback((index: number) => {
    if (index < 0) {
      requestClose()
      finishClose()
    }
  }, [finishClose, requestClose])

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
          else requestClose()
        }}
      />
    ),
    [keyboardOpen, requestClose],
  )

  if (!mounted) return null

  const header = (
    <View style={scrollable ? styles.pinned : undefined}>
      <BottomSheetHeader
        title={title}
        closeAccessibilityLabel={closeAccessibilityLabel}
        onRequestClose={requestClose}
        borderSubtle={tokens.borderSubtle}
        textPrimary={tokens.textPrimary}
        headerAppend={headerAppend}
      />
    </View>
  )
  const footerNode = footer ? (
    <View style={[styles.footer, styles.pinned, { borderTopColor: tokens.borderSubtle, paddingBottom: bottomPad }]}>
      {footer}
    </View>
  ) : null

  return (
    <View testID="bottom-sheet-host" pointerEvents={closing ? 'none' : 'box-none'} style={StyleSheet.absoluteFill}>
    <GorhomBottomSheet
      key={instanceKey}
      ref={sheetRef}
      index={0}
      snapPoints={scrollable ? snapPoints : undefined}
      enableDynamicSizing={!scrollable}
      maxDynamicContentSize={scrollable ? undefined : maxDynamicContentSize}
      topInset={insets.top}
      enablePanDownToClose
      animationConfigs={animationConfigs}
      onChange={(index) => { if (sheetGen === generationRef.current) handleChange(index) }}
      onAnimate={(_from, to) => { if (sheetGen === generationRef.current && to < 0) requestClose() }}
      onClose={() => { if (sheetGen === generationRef.current) finishClose() }}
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
    >
      {scrollable ? (
        <View style={styles.scrollColumn}>
          {header}
          <BottomSheetScrollView
            style={styles.scrollFlex}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: tokens.spaceSectionGap,
              paddingTop: tokens.spaceControlGap,
              paddingBottom: tokens.spaceSectionGap,
            }}
          >
            {children}
          </BottomSheetScrollView>
          {footerNode}
        </View>
      ) : (
        <BottomSheetView style={{ paddingBottom: bottomPad }}>
          {header}
          <View style={styles.bodyPad}>{children}</View>
          {footerNode}
        </BottomSheetView>
      )}
    </GorhomBottomSheet>
    </View>
  )
}
