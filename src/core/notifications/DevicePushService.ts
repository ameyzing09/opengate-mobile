import {
  registerDeviceRequestSchema,
  revokeDeviceRequestSchema,
} from '@/core/api/notificationSchemas'
import type { INativePushAdapter } from '@/core/interfaces/INativePushAdapter'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

type DevicePushDeps = {
  http: IHttpClient
  nativePush: INativePushAdapter & { platform(): 'IOS' | 'ANDROID' }
}

export class DevicePushService {
  private cachedPushToken: string | null = null

  constructor(private readonly deps: DevicePushDeps) {}

  async registerCurrentDevice(deviceLabel?: string): Promise<void> {
    try {
      const pushToken = await this.deps.nativePush.resolvePushToken()
      if (!pushToken) {
        return
      }
      this.cachedPushToken = pushToken
      const body = registerDeviceRequestSchema.parse({
        platform: this.deps.nativePush.platform(),
        pushToken,
        deviceLabel,
      })
      await this.deps.http.request('/api/v1/notifications/devices', {
        method: 'POST',
        body,
      })
    } catch {
      // Degrade gracefully when push is unavailable (Expo Go / simulator).
    }
  }

  async unregisterCurrentDevice(): Promise<void> {
    try {
      const pushToken = this.cachedPushToken ?? (await this.deps.nativePush.resolvePushToken())
      if (!pushToken) {
        return
      }
      const body = revokeDeviceRequestSchema.parse({ pushToken })
      await this.deps.http.request('/api/v1/notifications/devices', {
        method: 'DELETE',
        body,
      })
    } catch {
      // Non-blocking cleanup.
    } finally {
      this.cachedPushToken = null
    }
  }

  async getPushPermissionSummary(): Promise<'enabled' | 'denied' | 'unavailable'> {
    return this.deps.nativePush.getPermissionSummary()
  }
}