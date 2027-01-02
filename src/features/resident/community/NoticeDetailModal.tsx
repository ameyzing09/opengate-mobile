import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import type { Notice, NoticeCategory } from '@/core/notices/noticeSchemas'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { Stack } from '@/design-system/primitives/Stack'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

const CATEGORY_TONE: Record<NoticeCategory, BadgeTone> = {
  EMERGENCY: 'danger',
  MAINTENANCE: 'warning',
  EVENT: 'accent',
  GENERAL: 'neutral',
}

type Props = {
  notice: Notice | null
  onClose: () => void
  onRead: (noticeId: string) => void
}

export function NoticeDetailModal({ notice, onClose, onRead }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { notices } = useServices()
  const [readError, setReadError] = useState<string | null>(null)
  const onReadRef = useRef(onRead)
  onReadRef.current = onRead
  const noticeId = notice?.id

  useEffect(() => {
    if (!noticeId) return
    let alive = true
    setReadError(null)
    void notices
      .markRead(noticeId)
      .then(() => {
        if (alive) onReadRef.current(noticeId)
      })
      .catch((err: unknown) => {
        if (alive) setReadError(getApiErrorMessage(err))
      })
    return () => {
      alive = false
    }
  }, [noticeId, notices])

  return (
    <Modal
      visible={Boolean(notice)}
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
          <Text
            style={{
              flex: 1,
              color: tokens.textPrimary,
              fontFamily: fontFamilies.semiBold,
            }}
          >
            {t('mobile.community.noticeDetail')}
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
        {notice ? (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: tokens.spaceSectionGap,
              paddingBottom: insets.bottom + tokens.spaceSectionGap,
            }}
          >
            <Stack gap="section">
              <Badge
                label={t(`notices.category.${notice.category}`)}
                tone={CATEGORY_TONE[notice.category]}
              />
              <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
                {notice.title}
              </Text>
              <Text style={[{ color: tokens.textMuted, fontFamily: fontFamilies.medium }, tabularNums]}>
                {new Date(notice.createdAt).toLocaleString()}
              </Text>
              <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.regular }}>
                {notice.body}
              </Text>
              {readError ? (
                <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                  {readError}
                </Text>
              ) : null}
            </Stack>
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  )
}
