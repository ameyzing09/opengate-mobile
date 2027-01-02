import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { Notice, NoticeCategory } from '@/core/notices/noticeSchemas'
import { AnimatedCheck } from '@/design-system/primitives/AnimatedCheck'
import { Badge, type BadgeTone } from '@/design-system/primitives/Badge'
import { Stack } from '@/design-system/primitives/Stack'
import { SurfaceCard } from '@/design-system/primitives/SurfaceCard'
import { useTheme } from '@/design-system/ThemeProvider'
import { fontFamilies, tabularNums } from '@/design-system/tokens'

const CATEGORY_TONE: Record<NoticeCategory, BadgeTone> = {
  EMERGENCY: 'danger',
  MAINTENANCE: 'warning',
  EVENT: 'accent',
  GENERAL: 'neutral',
}

type Props = {
  notice: Notice
  onOpen: (notice: Notice) => void
}

export function NoticeCard({ notice, onOpen }: Props) {
  const { t } = useTranslation()
  const { tokens } = useTheme()
  return (
    <SurfaceCard onPress={() => onOpen(notice)}>
      <Stack gap="chip">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spaceChipGap }}>
          <Badge label={t(`notices.category.${notice.category}`)} tone={CATEGORY_TONE[notice.category]} />
          {notice.isPinned ? <Badge label={t('mobile.community.pinned')} tone="accent" /> : null}
          {notice.hasRead ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.spaceChipGap }}>
              <AnimatedCheck visible strokeColor={tokens.success} />
              <Badge label={t('notices.readTick')} tone="success" />
            </View>
          ) : null}
        </View>
        <Text style={{ color: tokens.textPrimary, fontFamily: fontFamilies.semiBold }}>
          {notice.title}
        </Text>
        <Text style={[{ color: tokens.textMuted, fontFamily: fontFamilies.regular }, tabularNums]}>
          {new Date(notice.createdAt).toLocaleString()}
        </Text>
      </Stack>
    </SurfaceCard>
  )
}
