import { Image, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { SkeletonCard } from '@/design-system/primitives/Skeleton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  open: boolean
  entryId: string | null
  onClose: () => void
  loadPhoto: (entryId: string) => Promise<string>
  evictPhoto: (entryId: string) => Promise<void>
}

export function VisitorPhotoModal({ open, entryId, onClose, loadPhoto, evictPhoto }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const [uri, setUri] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const imageStyle = useMemo(
    () => [
      styles.image,
      {
        aspectRatio: 4 / 3,
        width: '100%' as const,
        maxHeight: height * 0.7,
        maxWidth: width - tokens.spaceSectionGap * 2,
      },
    ],
    [height, tokens.spaceSectionGap, width],
  )

  useEffect(() => {
    if (!open || !entryId) {
      return
    }
    let alive = true
    setUri(null)
    setError(null)
    void loadPhoto(entryId)
      .then((local) => {
        if (alive) setUri(local)
      })
      .catch(() => {
        if (alive) setError(t('mobile.errors.generic'))
      })
    return () => {
      alive = false
    }
  }, [entryId, loadPhoto, open, t])

  const handleClose = () => {
    if (entryId) {
      void evictPhoto(entryId)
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
      <View style={[styles.root, { backgroundColor: tokens.bgCanvas, paddingTop: insets.top }]}>
        <View style={[styles.header, { paddingHorizontal: tokens.spaceSectionGap }]}>
          <Text style={{ flex: 1, color: tokens.textPrimary, fontFamily: fontFamilies.semiBold, fontSize: 18 }}>
            {t('resident.visitorPhoto')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.close')}
            onPress={handleClose}
            style={[styles.close, { minWidth: tokens.touchTarget, minHeight: tokens.touchTarget }]}
          >
            <X color={tokens.textPrimary} size={24} />
          </Pressable>
        </View>
        <View style={[styles.body, { paddingHorizontal: tokens.spaceSectionGap, paddingBottom: insets.bottom }]}>
          {error ? (
            <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
              {error}
            </Text>
          ) : uri ? (
            <Image source={{ uri }} style={imageStyle} accessibilityLabel={t('resident.visitorPhoto')} />
          ) : (
            <SkeletonCard />
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center' },
  close: { alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, justifyContent: 'center' },
  image: { borderRadius: 16, alignSelf: 'center' },
})
