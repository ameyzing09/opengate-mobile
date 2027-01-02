import { useEffect, useRef, useState } from 'react'
import { Image, Modal, Pressable, Text, View } from 'react-native'
import { File } from 'expo-file-system'
import { X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { sniffDocumentMime } from '@/core/http/sniffDocumentMime'
import { SkeletonCard } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { Badge } from '@/design-system/primitives/Badge'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { shareAuthenticatedFile } from '@/features/resident/shared/shareAuthenticatedFile'

type Props = {
  open: boolean
  title: string
  fileName: string
  mimeType: string
  onClose: () => void
  load: () => Promise<string>
  evict: () => Promise<void>
}

async function resolveMime(localUri: string, fallback: string): Promise<string> {
  try {
    const bytes = await new File(localUri).bytes()
    return sniffDocumentMime(bytes.subarray(0, 16), fallback)
  } catch {
    return fallback
  }
}

export function AuthenticatedDocumentModal({
  open,
  title,
  fileName,
  mimeType,
  onClose,
  load,
  evict,
}: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const [uri, setUri] = useState<string | null>(null)
  const [resolvedMime, setResolvedMime] = useState(mimeType)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const loadRef = useRef(load)
  const evictRef = useRef(evict)
  loadRef.current = load
  evictRef.current = evict

  useEffect(() => {
    if (!open) return
    let alive = true
    setUri(null)
    setError(null)
    setResolvedMime(mimeType)
    void loadRef
      .current()
      .then(async (local) => {
        if (!alive) {
          await evictRef.current()
          return
        }
        setResolvedMime(await resolveMime(local, mimeType))
        if (alive) setUri(local)
        else await evictRef.current()
      })
      .catch(async () => {
        if (alive) setError(t('mobile.errors.generic'))
        else await evictRef.current()
      })
    return () => {
      alive = false
      void evictRef.current()
    }
  }, [mimeType, open, t, tick])

  const handleClose = () => {
    void evictRef.current()
    setUri(null)
    onClose()
  }

  const isImage = resolvedMime.startsWith('image/')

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
            {title}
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
            paddingBottom: insets.bottom + tokens.spaceSectionGap,
          }}
        >
          {error ? (
            <Stack gap="control">
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
              <TactileButton label={t('ux.retry')} onPress={() => setTick((n) => n + 1)} />
            </Stack>
          ) : uri && isImage ? (
            <Image
              source={{ uri }}
              resizeMode="contain"
              style={{ width: '100%', flex: 1 }}
              accessibilityLabel={title}
            />
          ) : uri ? (
            <SurfaceCard>
              <Stack gap="control">
                <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>{title}</Text>
                <Text style={{ color: tokens.textMuted, fontFamily: fontFamilies.regular }}>{fileName}</Text>
                <Badge label={t('mobile.accounts.mimeBadge', { mime: resolvedMime })} />
                <TactileButton
                  label={t('mobile.accounts.openPdf')}
                  onPress={() =>
                    void shareAuthenticatedFile({
                      localUri: uri,
                      fileName,
                      mimeType: resolvedMime,
                      dialogTitle: title,
                    }).catch(() => setError(t('mobile.errors.generic')))
                  }
                />
              </Stack>
            </SurfaceCard>
          ) : (
            <SkeletonCard />
          )}
        </View>
      </View>
    </Modal>
  )
}
