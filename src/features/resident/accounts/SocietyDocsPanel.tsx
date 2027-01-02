import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { GovernanceDocCategory, GovernanceDocument } from '@/core/handover/handoverSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { Badge } from '@/design-system/primitives/Badge'
import { SkeletonList } from '@/design-system/primitives/Skeleton'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { TactileButton } from '@/design-system/primitives/TactileButton'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'
import { AuthenticatedDocumentModal } from '@/features/resident/shared/AuthenticatedDocumentModal'
import { useServices } from '@/providers/ServicesProvider'

const CATEGORIES: GovernanceDocCategory[] = [
  'REGISTRATION_CERT',
  'BYLAWS',
  'BLUEPRINT',
  'AGM_MINUTES',
  'SGM_MINUTES',
  'AMC_CONTRACT',
  'BANK_STATEMENT',
  'OTHER',
]

export function SocietyDocsPanel() {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  const { handover } = useServices()
  const [category, setCategory] = useState<GovernanceDocCategory | undefined>(undefined)
  const [docs, setDocs] = useState<GovernanceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [viewer, setViewer] = useState<GovernanceDocument | null>(null)

  const refresh = useCallback(async () => {
    try {
      const rows = await handover.listPublicDocuments(category)
      setDocs(rows.filter((doc) => doc.visibility === 'PUBLIC' && !doc.isArchived))
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [category, handover])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const loadDoc = useCallback(
    () => (viewer ? handover.fetchDocumentUri(viewer.id) : Promise.reject(new Error('missing'))),
    [handover, viewer],
  )
  const evictDoc = useCallback(
    () => (viewer ? handover.evictDocument(viewer.id) : Promise.resolve()),
    [handover, viewer],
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
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true)
            void refresh().finally(() => setRefreshing(false))
          }}
        />
      }
    >
      <Stack gap="section">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
          <TactileButton
            variant={!category ? 'primary' : 'ghost'}
            label={t('mobile.accounts.allCategories')}
            onPress={() => setCategory(undefined)}
          />
          {CATEGORIES.map((value) => (
            <TactileButton
              key={value}
              variant={category === value ? 'primary' : 'ghost'}
              label={t(`vault.docCategory.${value}`)}
              onPress={() => setCategory(value)}
            />
          ))}
        </View>
        {docs.length === 0 ? (
          <Text style={{ color: tokens.textMuted }}>{t('vault.docsEmpty')}</Text>
        ) : (
          docs.map((doc) => (
            <SurfaceCard key={doc.id}>
              <Stack gap="chip">
                <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>{doc.title}</Text>
                <Badge label={t(`vault.docCategory.${doc.category}`)} />
                {doc.documentDate ? (
                  <Text style={[tabularNums, { color: tokens.textMuted }]}>{doc.documentDate}</Text>
                ) : null}
                {doc.notes ? <Text style={{ color: tokens.textMuted }}>{doc.notes}</Text> : null}
                <TactileButton variant="ghost" label={t('vault.viewDoc')} onPress={() => setViewer(doc)} />
              </Stack>
            </SurfaceCard>
          ))
        )}
      </Stack>
      <AuthenticatedDocumentModal
        open={Boolean(viewer)}
        title={viewer?.title ?? t('mobile.accounts.documentTitle')}
        fileName={viewer?.fileName ?? ''}
        mimeType={viewer?.mimeType ?? 'application/pdf'}
        onClose={() => setViewer(null)}
        load={loadDoc}
        evict={evictDoc}
      />
    </ScrollView>
  )
}
