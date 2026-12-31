import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, UserRound } from 'lucide-react-native'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { IconTapButton } from '@/design-system/primitives/IconTapButton'
import { AccountSheet } from '@/design-system/primitives/AccountSheet'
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
  const { t } = useTranslation()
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
          <View style={styles.headerRow}>
            {onBack ? (
              <IconTapButton accessibilityLabel={t('flatKyc.back')} onPress={onBack}>
                <ChevronLeft size={22} color={tokens.textPrimary} />
              </IconTapButton>
            ) : (
              <View style={styles.backSpacer} />
            )}
            {title ? (
              <Text
                style={[styles.title, { color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }]}
                numberOfLines={1}
              >
                {title}
              </Text>
            ) : (
              <View style={styles.flex} />
            )}
            <View style={styles.headerEnd}>
              {headerAction}
              {accountVisible ? (
                <IconTapButton
                  accessibilityLabel={t('account.openMenu')}
                  onPress={openAccount}
                  style={styles.accountBtn}
                >
                  <UserRound size={20} color={tokens.textPrimary} />
                </IconTapButton>
              ) : null}
            </View>
          </View>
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

const styles = StyleSheet.create({
  host: { flex: 1 },
  root: { flex: 1 },
  safe: { flex: 1 },
  version: { textAlign: 'center', fontSize: 11, marginTop: 2, zIndex: 2 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    zIndex: 10,
    elevation: 8,
  },
  backSpacer: { width: 44 },
  title: { flex: 1, fontSize: 18, textAlign: 'center' },
  headerEnd: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 44 },
  accountBtn: { zIndex: 11 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  sheetLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 200,
    elevation: 200,
  },
})