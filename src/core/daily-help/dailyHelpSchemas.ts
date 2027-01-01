import { z } from 'zod'

export const dailyHelpRoleSchema = z.enum([
  'MAID',
  'COOK',
  'DRIVER',
  'NANNY',
  'GARDENER',
  'OTHER',
])

export const attendanceDirectionSchema = z.enum(['IN', 'OUT'])

export const linkedFlatSchema = z.object({
  flatId: z.string().uuid(),
  wing: z.string(),
  flatNumber: z.string(),
})

export const dailyHelpStaffSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  role: dailyHelpRoleSchema,
  isActive: z.boolean(),
  currentStatus: attendanceDirectionSchema,
  linkedFlats: z.array(linkedFlatSchema),
  todayLogs: z
    .array(
      z.object({
        direction: attendanceDirectionSchema,
        recordedAt: z.string(),
      }),
    )
    .optional(),
  phone: z.string().optional(),
  pinCode: z.string().optional(),
  qrPayload: z.string().optional(),
  createdAt: z.string().optional(),
})

export const attendanceRecordSchema = z.object({
  id: z.string().uuid(),
  staffId: z.string().uuid(),
  fullName: z.string(),
  direction: attendanceDirectionSchema,
  recordedAt: z.string(),
})

export const GUARD_DAILY_HELP_KEYS = [
  'id',
  'fullName',
  'role',
  'isActive',
  'currentStatus',
  'linkedFlats',
] as const

export type DailyHelpStaff = z.infer<typeof dailyHelpStaffSchema>
export type AttendanceRecord = z.infer<typeof attendanceRecordSchema>
export type DailyHelpRole = z.infer<typeof dailyHelpRoleSchema>

export function assertGuardDailyHelpPrivacy(row: DailyHelpStaff): void {
  if (row.phone !== undefined || row.pinCode !== undefined || row.qrPayload !== undefined) {
    throw new Error('Guard daily-help payload must not include phone, PIN, or QR')
  }
}