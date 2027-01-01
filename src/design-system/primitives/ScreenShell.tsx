import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native'
import { screenShellStyles as styles } from '@/design-system/primitives/screenShellStyles'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ReactNode } from 'react'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { AccountSheet } from '@/design-system/primitives/AccountSheet'
import { ScreenShellHeader } from '@/design-system/primitives/ScreenShellHeader'
import { appVersion } from '@/appVersion'

type Props = ViewProps & {
  title?: string
  children: ReactNode
  onBack?: () => void
  headerAction?: ReactNode
  onAccountPress?: () => void
  showAccountControl?: boolean
  accountSheetOpen?: boolean
  onAccountSheetOpenChange?: (open: boolean) => void
  accountUnsyncedCount?: number
  onSignOut?: () => void
  sheets?: ReactNode
  footer?: ReactNode
  scroll?: boolean
}

export function ScreenShell({
  title,
  children,
  onBack,
  headerAction,
  onAccountPress,
  showAccountControl,
  accountSheetOpen,
  onAccountSheetOpenChange,
  accountUnsyncedCount = 0,
  onSignOut,
  sheets,
  footer,
  scroll = true,
  style,
}: Props) {
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const [internalAccountOpen, setInternalAccountOpen] = useState(false)
  const Body = scroll ? ScrollView : View
  const accountVisible =
    showAccountControl ?? Boolean(onAccountPress)
  const accountOpen = accountSheetOpen ?? internalAccountOpen
  const setAccountOpen = (open: boolean) => {
    onAccountSheetOpenChange?.(open)
    if (accountSheetOpen === undefined) {
      setInternalAccountOpen(open)
    }
  }
  const bottomPadding = footer
    ? tokens.dockClearance + insets.bottom + 24
    : Math.max(insets.bottom, 16)

  const openAccount = () => {
    setAccountOpen(true)
    onAccountPress?.()
  }

  return (
    <View style={[styles.host, style]}>
      <View style={styles.root}>
        <LinearGradient
          colors={[tokens.canvasMint, tokens.bgCanvas, tokens.canvasPeach]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
          <Text style={[styles.version, { color: tokens.textMuted, fontFamily: fontFamilies.medium }]}>
            v{appVersion}
          </Text>
          <ScreenShellHeader
            title={title}
            onBack={onBack}
            headerAction={headerAction}
            accountVisible={accountVisible}
            onAccountPress={openAccount}
          />
          <Body
            contentContainerStyle={[
              styles.content,
              {
                paddingBottom: bottomPadding,
                maxWidth: tokens.shellMax,
                alignSelf: 'center',
                width: '100%',
              },
            ]}
            style={[styles.flex, !scroll ? { paddingBottom: bottomPadding } : null]}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </Body>
          {footer}
        </SafeAreaView>
      </View>
      <View style={styles.sheetLayer} pointerEvents="box-none">
        {accountVisible ? (
          <AccountSheet
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            unsyncedCount={accountUnsyncedCount}
            onSignOut={onSignOut}
          />
        ) : null}
        {sheets}
      </View>
    </View>
  )
}
