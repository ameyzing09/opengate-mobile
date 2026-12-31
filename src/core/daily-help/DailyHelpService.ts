import * as Crypto from 'expo-crypto'
import { parseWrappedList } from '@/core/http/parseWrappedList'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  attendanceRecordSchema,
  dailyHelpStaffSchema,
  type AttendanceRecord,
  type DailyHelpStaff,
} from '@/core/daily-help/dailyHelpSchemas'

export type CheckInOutInput = {
  pinOrQrToken: string
  direction?: 'IN' | 'OUT'
}

export class DailyHelpService {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<DailyHelpStaff[]> {
    const raw = await this.http.request<unknown>('/api/v1/daily-help')
    return parseWrappedList(dailyHelpStaffSchema, raw)
  }

  async checkInOut(input: CheckInOutInput): Promise<AttendanceRecord> {
    const clientIdempotencyKey = Crypto.randomUUID()
    const pinOrQrToken = input.pinOrQrToken.trim()
    const raw = await this.http.request<unknown>('/api/v1/daily-help/check-in-out', {
      method: 'POST',
      body: {
        pinOrQrToken,
        clientIdempotencyKey,
        ...(input.direction ? { direction: input.direction } : {}),
      },
    })
    return attendanceRecordSchema.parse(raw)
  }

  async listMyFlatLogs(): Promise<AttendanceRecord[]> {
    const raw = await this.http.request<unknown>('/api/v1/daily-help/my-flat/logs')
    return parseWrappedList(attendanceRecordSchema, raw)
  }
}