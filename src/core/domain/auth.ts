import type { UserRole } from '@/core/domain/roles'

export type AuthUser = {
  id: string
  displayName: string
  role: UserRole
  flatId: string | null
  preferredLocale: string
}