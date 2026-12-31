import { Image, StyleSheet, Text, View } from 'react-native'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'
import { SkeletonCard } from '@/design-system/primitives/Skeleton'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'

type Props = {
  open: boolean
  entryId: string | null
  onClose: () => void
  loadPhoto: (entryId: string) => Promise<string>
  evictPhoto: (entryId: string) => Promise<void>
}

export function VisitorPhotoSheet({ open, entryId, onClose, loadPhoto, evictPhoto }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const [uri, setUri] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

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
    <BottomSheet
      open={open}
      title={t('resident.visitorPhoto')}
      onClose={handleClose}
      closeAccessibilityLabel={t('a11y.close')}
      footer={<TactileButton label={t('a11y.close')} onPress={handleClose} />}
    >
      {error ? (
        <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>{error}</Text>
      ) : uri ? (
        <Image source={{ uri }} style={styles.image} accessibilityLabel={t('resident.visitorPhoto')} />
      ) : (
        <SkeletonCard />
      )}
      <View />
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  image: { width: '100%', height: 280, borderRadius: 16 },
})