import { useCallback, useEffect, useState } from 'react'
import { ScrollView, Text } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { KycDocument, TenantLease } from '@/core/kyc/kycSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { AuthenticatedDocumentModal } from '@/features/resident/shared/AuthenticatedDocumentModal'
import { useServices } from '@/providers/ServicesProvider'

function statusTone(status: TenantLease['verificationStatus']): BadgeTone {
  if (status === 'VERIFIED') return 'success'
  if (status === 'REJECTED') return 'danger'
  return 'warning'
}

export function TenantKycPanel() {
  const { t } = useTranslation()
  const router = useRouter()
  const { tokens } = useTheme()
  const { kyc } = useServices()
  const [leases, setLeases] = useState<TenantLease[]>([])
  const [docs, setDocs] = useState<KycDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewer, setViewer] = useState<KycDocument | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [leaseRows, docRows] = await Promise.all([kyc.listLeases(), kyc.listDocuments()])
      setLeases(leaseRows)
      setDocs(docRows)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [kyc])

  useFocusEffect(useCallback(() => { void refresh() }, [refresh]))
  useEffect(() => { void refresh() }, [refresh])

  const loadDoc = useCallback(
    () => (viewer ? kyc.fetchDocumentUri(viewer.id) : Promise.reject(new Error('missing'))),
    [kyc, viewer],
  )
  const evictDoc = useCallback(
    () => (viewer ? kyc.evictDocument(viewer.id) : Promise.resolve()),
    [kyc, viewer],
  )

  if (loading) return <SkeletonList count={4} />
  if (error) {
    return (
      <Stack gap="control">
        <Text accessibilityRole="alert" style={{ color: tokens.danger, fontFamily: fontFamilies.medium }}>
          {error}
        </Text>
        <TactileButton label={t('ux.retry')} onPress={() => void refresh()} />
      </Stack>
    )
  }

  return (
    <ScrollView style={{ flex: 1 }}>
      <Stack gap="section">
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {t('kyc.leasesTitle')}
        </Text>
        {leases.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('kyc.emptyLeases')}</Text>
        ) : (
          leases.map((lease) => (
            <SurfaceCard key={lease.id}>
              <Stack gap="chip">
                <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
                  {lease.tenantFullName}
                </Text>
                <Text style={[tabularNums, { color: tokens.textMuted }]}>
                  {t('kyc.leaseDates', { start: lease.leaseStartDate, end: lease.leaseEndDate })}
                </Text>
                <Badge label={t(`kyc.status.${lease.verificationStatus}`)} tone={statusTone(lease.verificationStatus)} />
                {lease.verificationStatus === 'REJECTED' && lease.rejectionReason ? (
                  <Text style={{ color: tokens.danger }}>{lease.rejectionReason}</Text>
                ) : null}
              </Stack>
            </SurfaceCard>
          ))
        )}
        <TactileButton
          variant="ghost"
          label={t('mobile.kyc.addLease')}
          onPress={() => router.push('/(resident)/add-lease')}
        />
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {t('kyc.documentsTitle')}
        </Text>
        {docs.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('kyc.emptyDocs')}</Text>
        ) : (
          docs.map((doc) => (
            <SurfaceCard key={doc.id}>
              <Stack gap="chip">
                <Badge label={t(`kyc.docType.${doc.docType}`)} />
                <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.medium }}>{doc.fileName}</Text>
                <Badge label={t(`kyc.status.${doc.verificationStatus}`)} tone={statusTone(doc.verificationStatus)} />
                {doc.reviewNote ? <Text style={{ color: tokens.textMuted }}>{doc.reviewNote}</Text> : null}
                <TactileButton variant="ghost" label={t('kyc.view')} onPress={() => setViewer(doc)} />
              </Stack>
            </SurfaceCard>
          ))
        )}
        <TactileButton
          variant="ghost"
          label={t('mobile.kyc.uploadDoc')}
          onPress={() => router.push('/(resident)/upload-kyc')}
        />
      </Stack>
      <AuthenticatedDocumentModal
        open={Boolean(viewer)}
        title={t('kyc.previewTitle')}
        fileName={viewer?.fileName ?? ''}
        mimeType={viewer?.mimeType ?? 'application/pdf'}
        onClose={() => setViewer(null)}
        load={loadDoc}
        evict={evictDoc}
      />
    </ScrollView>
  )
}
