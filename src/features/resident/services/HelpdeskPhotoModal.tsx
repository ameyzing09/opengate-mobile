import { Image, Modal, Pressable, Text, useWindowDimensions, View } from 'react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import type { HelpdeskPhotoKind } from '@/core/helpdesk/helpdeskSchemas'
import { SkeletonCard } from '@/design-system/primitives/Skeleton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  open: boolean
  ticketId: string | null
  kind: HelpdeskPhotoKind | null
  onClose: () => void
  loadPhoto: (ticketId: string, kind: HelpdeskPhotoKind) => Promise<string>
  evictPhoto: (ticketId: string, kind: HelpdeskPhotoKind) => Promise<void>
}

export function HelpdeskPhotoModal({
  open,
  ticketId,
  kind,
  onClose,
  loadPhoto,
  evictPhoto,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const [uri, setUri] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const loadPhotoRef = useRef(loadPhoto)
  const evictPhotoRef = useRef(evictPhoto)
  loadPhotoRef.current = loadPhoto
  evictPhotoRef.current = evictPhoto

  const imageStyle = useMemo(
    () => ({
      aspectRatio: 4 / 3,
      width: '100%' as const,
      maxHeight: height * 0.7,
      maxWidth: width - tokens.spaceSectionGap * 2,
      borderRadius: tokens.radiusCard,
      alignSelf: 'center' as const,
    }),
    [height, tokens.radiusCard, tokens.spaceSectionGap, width],
  )

  useEffect(() => {
    if (!open || !ticketId || !kind) return
    let alive = true
    setUri(null)
    setError(null)
    void loadPhotoRef.current(ticketId, kind)
      .then((local) => {
        if (alive) {
          setUri(local)
          return
        }
        void evictPhotoRef.current(ticketId, kind)
      })
      .catch(() => {
        if (alive) {
          setError(t('mobile.errors.generic'))
          return
        }
        void evictPhotoRef.current(ticketId, kind)
      })
    return () => {
      alive = false
      void evictPhotoRef.current(ticketId, kind)
    }
  }, [kind, open, t, ticketId])

  const handleClose = () => {
    if (ticketId && kind) {
      void evictPhotoRef.current(ticketId, kind)
    }
    setUri(null)
    onClose()
  }

  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={handleClose}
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
            {t('helpdesk.viewPhoto')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.close')}
            onPress={handleClose}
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
            justifyContent: 'center',
            paddingHorizontal: tokens.spaceSectionGap,
            paddingBottom: insets.bottom,
          }}
        >
          {error ? (
            <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
              {error}
            </Text>
          ) : uri ? (
            <Image source={{ uri }} style={imageStyle} accessibilityLabel={t('helpdesk.viewPhoto')} />
          ) : (
            <SkeletonCard />
          )}
        </View>
      </View>
    </Modal>
  )
}
