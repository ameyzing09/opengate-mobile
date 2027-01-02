import { useCallback, useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { File } from 'expo-file-system'
import { useTranslation } from 'react-i18next'
import type { KycDocType, TenantLease } from '@/core/kyc/kycSchemas'
import { KYC_MAX_BYTES } from '@/core/kyc/kycSchemas'
import { ApiRequestError, getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { Stack } from '@/design-system/primitives/Stack'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies } from '@/design-system/tokens'
import { PhotoCaptureModal } from '@/features/guard/PhotoCaptureModal'
import { isAllowedKycMime, pickKycDocument, type PickedKycFile } from '@/features/resident/flat/kycFilePick'
import { safeBack } from '@/features/shared/safeBack'
import { useServices } from '@/providers/ServicesProvider'

const DOC_TYPES: KycDocType[] = [
  'RENT_AGREEMENT',
  'POLICE_VERIFICATION',
  'OWNER_ID_PROOF',
  'TENANT_ID_PROOF',
  'OTHER',
]

export function UploadKycScreen() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { kyc, photoCompression } = useServices()
  const [docType, setDocType] = useState<KycDocType>('RENT_AGREEMENT')
  const [leases, setLeases] = useState<TenantLease[]>([])
  const [leaseId, setLeaseId] = useState<string | undefined>(undefined)
  const [file, setFile] = useState<PickedKycFile | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void kyc.listLeases().then(setLeases).catch((err: unknown) => setError(getApiErrorMessage(err)))
  }, [kyc])

  const applyFile = (next: PickedKycFile) => {
    if (!isAllowedKycMime(next.mimeType)) {
      setError(t('mobile.kyc.unsupportedType'))
      setFile(null)
      return
    }
    if (next.sizeBytes > KYC_MAX_BYTES) {
      setError(t('kyc.fileTooLarge'))
      setFile(null)
      return
    }
    setError(null)
    setFile(next)
  }

  const onCaptured = useCallback(
    async (uri: string) => {
      try {
        const compressed = await photoCompression.compressImageForUpload(uri)
        applyFile({
          uri: compressed.uri,
          fileName: compressed.name,
          mimeType: compressed.type,
          sizeBytes: new File(compressed.uri).size,
        })
      } catch (err) {
        setError(getApiErrorMessage(err))
      }
    },
    [photoCompression, t],
  )

  const submit = async () => {
    if (!file) return
    setSaving(true)
    setError(null)
    try {
      await kyc.uploadDocument({
        ...file,
        docType,
        tenantLeaseId: leaseId,
      })
      safeBack()
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'FILE_TOO_LARGE') {
        setError(t('kyc.fileTooLarge'))
      } else if (err instanceof ApiRequestError && err.code === 'UNSUPPORTED_MEDIA') {
        setError(t('mobile.kyc.unsupportedType'))
      } else {
        setError(getApiErrorMessage(err))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell title={t('mobile.kyc.uploadDoc')} onBack={safeBack} scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          <Stack gap="control">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
              {DOC_TYPES.map((value) => (
                <TactileButton
                  key={value}
                  variant={docType === value ? 'primary' : 'ghost'}
                  label={t(`kyc.docType.${value}`)}
                  onPress={() => setDocType(value)}
                />
              ))}
            </View>
            <Text style={{ color: tokens.textMuted }}>{t('mobile.kyc.selectLease')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
              <TactileButton
                variant={!leaseId ? 'primary' : 'ghost'}
                label={t('mobile.kyc.noLease')}
                onPress={() => setLeaseId(undefined)}
              />
              {leases.map((lease) => (
                <TactileButton
                  key={lease.id}
                  variant={leaseId === lease.id ? 'primary' : 'ghost'}
                  label={lease.tenantFullName}
                  onPress={() => setLeaseId(lease.id)}
                />
              ))}
            </View>
            <Text style={{ color: tokens.textMuted }}>{t('kyc.fileHint')}</Text>
            <TactileButton variant="ghost" label={t('mobile.kyc.takePhoto')} onPress={() => setCameraOpen(true)} />
            <TactileButton
              variant="ghost"
              label={t('mobile.kyc.pickFile')}
              onPress={() =>
                void pickKycDocument()
                  .then((picked) => {
                    if (picked) applyFile(picked)
                  })
                  .catch((err: unknown) => setError(getApiErrorMessage(err)))
              }
            />
            {file ? (
              <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>{file.fileName}</Text>
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
                {error}
              </Text>
            ) : null}
            <TactileButton
              label={t('mobile.kyc.upload')}
              loading={saving}
              disabled={saving || !file}
              onPress={() => void submit()}
            />
          </Stack>
        </ScrollView>
      </KeyboardAvoidingView>
      <PhotoCaptureModal open={cameraOpen} onClose={() => setCameraOpen(false)} onCaptured={(uri) => void onCaptured(uri)} />
    </ScreenShell>
  )
}
