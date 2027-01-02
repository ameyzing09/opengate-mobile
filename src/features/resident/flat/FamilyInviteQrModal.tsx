import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { OfflineQrCode } from '@/design-system/primitives/OfflineQrCode'
import { Stack } from '@/design-system/primitives/Stack'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

type Props = {
  open: boolean
  payload: string | null
  rawCode: string | null
  onClose: () => void
}

export function FamilyInviteQrModal({ open, payload, rawCode, onClose }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const qrSize = Math.max(tokens.touchTarget * 4, width - tokens.spaceSectionGap * 4)

  return (
    <Modal
      visible={open && Boolean(payload)}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: tokens.bgCanvas, paddingTop: insets.top }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: tokens.spaceSectionGap,
          }}
        >
          <Text style={{ flex: 1, color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
            {t('mobile.familyInvite.qrLabel')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.close')}
            onPress={onClose}
            style={{
              minWidth: tokens.touchTarget,
              minHeight: tokens.touchTarget,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X color={tokens.textPrimary} size={tokens.touchTarget / 2} />
          </Pressable>
        </View>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingBottom: insets.bottom,
            paddingHorizontal: tokens.spaceSectionGap,
          }}
        >
          <Stack gap="section">
            {payload ? (
              <OfflineQrCode
                value={payload}
                size={qrSize}
                accessibilityLabel={t('mobile.familyInvite.qrLabel')}
              />
            ) : null}
            {rawCode ? (
              <Text
                style={[
                  tabularNums,
                  { textAlign: 'center', color: tokens.textPrimary, fontFamily: fontFamilies.semiBold, fontSize: 28 },
                ]}
              >
                {rawCode}
              </Text>
            ) : null}
          </Stack>
        </View>
      </View>
    </Modal>
  )
}
