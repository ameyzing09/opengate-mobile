import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import type { INativePushAdapter } from '@/core/interfaces/INativePushAdapter'

const ANDROID_CHANNEL_ID = 'opengate-gate-alerts'

export class ExpoNativePushAdapter implements INativePushAdapter {
  private channelReady = false

  async getPermissionSummary(): Promise<'enabled' | 'denied' | 'unavailable'> {
    try {
      const settings = await Notifications.getPermissionsAsync()
      if (settings.status !== 'granted') {
        return settings.status === 'denied' ? 'denied' : 'unavailable'
      }
      const token = await this.resolvePushToken()
      return token ? 'enabled' : 'unavailable'
    } catch {
      return 'unavailable'
    }
  }

  async resolvePushToken(): Promise<string | null> {
    try {
      await this.ensureAndroidChannel()
      const permission = await Notifications.requestPermissionsAsync()
      if (permission.status !== 'granted') {
        return null
      }
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId
      if (!projectId || typeof projectId !== 'string') {
        return null
      }
      const token = await Notifications.getExpoPushTokenAsync({ projectId })
      return token.data
    } catch {
      return null
    }
  }

  platform(): 'IOS' | 'ANDROID' {
    return Platform.OS === 'ios' ? 'IOS' : 'ANDROID'
  }

  private async ensureAndroidChannel(): Promise<void> {
    if (this.channelReady || Platform.OS !== 'android') {
      return
    }
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Gate alerts',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 180, 120, 180],
      bypassDnd: false,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    })
    this.channelReady = true
  }
}