import type { PropsWithChildren } from 'react'
import { Platform, View } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'

/**
 * Renders bottom-sheet modals above React Navigation native screens (Expo Router).
 * @see https://github.com/gorhom/react-native-bottom-sheet/issues/832
 */
export function BottomSheetModalContainer({ children }: PropsWithChildren) {
  if (Platform.OS === 'ios') {
    return <FullWindowOverlay>{children}</FullWindowOverlay>
  }
  return (
    <View style={{ flex: 1, zIndex: 1000, elevation: 1000 }} pointerEvents="box-none">
      {children}
    </View>
  )
}