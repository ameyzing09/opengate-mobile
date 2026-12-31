export const USER_ROLES = [
  'CHAIRMAN',
  'SECRETARY',
  'TREASURER',
  'GUARD',
  'RESIDENT',
] as const

export type UserRole = (typeof USER_ROLES)[number]

export const OFFICE_ROLES = ['CHAIRMAN', 'SECRETARY', 'TREASURER'] as const

export type OfficeRole = (typeof OFFICE_ROLES)[number]

export function isOfficeRole(role: UserRole): role is OfficeRole {
  return (OFFICE_ROLES as readonly string[]).includes(role)
}