import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { HelpdeskCategory, HelpdeskPriority } from '@/core/helpdesk/helpdeskSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { PillInput } from '@/design-system/primitives/PillInput'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { PhotoCaptureModal } from '@/features/guard/PhotoCaptureModal'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

const CATEGORIES: HelpdeskCategory[] = [
  'PLUMBING',
  'ELECTRICAL',
  'LIFT',
  'HOUSEKEEPING',
  'SECURITY',
  'OTHER',
]
const PRIORITIES: HelpdeskPriority[] = ['LOW', 'MEDIUM', 'HIGH']

export function RaiseTicketScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { helpdesk } = useServices()
  const [category, setCategory] = useState<HelpdeskCategory>('PLUMBING')
  const [priority, setPriority] = useState<HelpdeskPriority>('MEDIUM')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [photoUri, setPhotoUri] = useState<string | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setSaving(true)
    setError(null)
    try {
      const issuePhotoKey = photoUri ? await helpdesk.uploadPhoto(photoUri) : undefined
      await helpdesk.createTicket({ category, priority, title, description, issuePhotoKey })
      safeBack()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell title={t('helpdesk.raiseTitle')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
          <Stack gap="control">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
              {CATEGORIES.map((value) => (
                <TactileButton
                  key={value}
                  variant={category === value ? 'primary' : 'ghost'}
                  label={t(`helpdesk.category.${value}`)}
                  onPress={() => setCategory(value)}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
              {PRIORITIES.map((value) => (
                <TactileButton
                  key={value}
                  variant={priority === value ? 'primary' : 'ghost'}
                  label={t(`helpdesk.priority.${value}`)}
                  onPress={() => setPriority(value)}
                />
              ))}
            </View>
            <PillInput
              accessibilityLabel={t('helpdesk.titleLabel')}
              placeholder={t('helpdesk.titleLabel')}
              value={title}
              onChangeText={setTitle}
            />
            <PillInput
              accessibilityLabel={t('helpdesk.descriptionLabel')}
              placeholder={t('helpdesk.descriptionLabel')}
              value={description}
              onChangeText={setDescription}
              multiline
            />
            <TactileButton
              variant="ghost"
              label={t('gate.takePhoto')}
              onPress={() => setCameraOpen(true)}
            />
            {photoUri ? (
              <Stack gap="chip">
                <Image
                  source={{ uri: photoUri }}
                  style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: tokens.radiusCard }}
                />
                <View style={{ flexDirection: 'row', gap: tokens.spaceControlGap }}>
                  <Pressable onPress={() => setCameraOpen(true)} style={{ minHeight: tokens.touchTarget, justifyContent: 'center' }}>
                    <Text style={{ color: tokens.accent, fontFamily: fontFamilies.medium }}>
                      {t('gate.retakePhoto')}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => setPhotoUri(null)} style={{ minHeight: tokens.touchTarget, justifyContent: 'center' }}>
                    <Text style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                      {t('gate.removePhoto')}
                    </Text>
                  </Pressable>
                </View>
              </Stack>
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
            ) : null}
            <TactileButton
              label={t('helpdesk.submitComplaint')}
              loading={saving}
              disabled={saving || title.trim().length === 0 || description.trim().length === 0}
              onPress={() => void submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
      <PhotoCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptured={setPhotoUri}
      />
    </ScreenShell>
  )
}
