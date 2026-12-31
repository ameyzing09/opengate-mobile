import GorhomBottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet'
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { SPRINGS } from '@/design-system/motion'

type Props = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  headerAppend?: ReactNode
  closeAccessibilityLabel: string
  snapPoints?: string[]
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  footer,
  headerAppend,
  closeAccessibilityLabel,
  snapPoints: snapPointsProp,
}: Props) {
  const sheetRef = useRef<BottomSheetMethods>(null)
  const openRef = useRef(open)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const snapPoints = useMemo(() => snapPointsProp ?? ['52%', '88%'], [snapPointsProp])
  const animationConfigs = useBottomSheetSpringConfigs(SPRINGS.sheet)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardOpen(true))
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false))
    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  useEffect(() => {
    if (open) sheetRef.current?.snapToIndex(0)
    else sheetRef.current?.close()
  }, [open])

  const handleChange = useCallback(
    (index: number) => {
      if (index < 0 && openRef.current) onClose()
    },
    [onClose],
  )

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

  return (
    <GorhomBottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      topInset={insets.top}
      bottomInset={insets.bottom}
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
    >
      <View style={styles.sheet}>
        <View style={styles.header}>
          <Text
            style={[styles.title, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}
          >
            {title}
          </Text>
          <View style={styles.headerActions}>
            {headerAppend}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeAccessibilityLabel}
              hitSlop={12}
              onPress={() => sheetRef.current?.close()}
              style={[styles.close, { borderColor: tokens.borderSubtle }]}
            >
              <Text style={[styles.closeGlyph, { color: tokens.textPrimary }]}>×</Text>
            </Pressable>
          </View>
        </View>
        <BottomSheetScrollView
          style={styles.scroll}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </BottomSheetScrollView>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                borderTopColor: tokens.borderSubtle,
                paddingBottom: Math.max(16, insets.bottom),
              },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </View>
    </GorhomBottomSheet>
  )
}

const styles = StyleSheet.create({
  sheetLayer: { zIndex: 200, elevation: 200 },
  sheet: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 8,
  },
  title: { flex: 1, fontSize: 18 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: { fontSize: 22, lineHeight: 24, marginTop: -2 },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
})