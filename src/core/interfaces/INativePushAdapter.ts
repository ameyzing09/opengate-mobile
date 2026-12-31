export type PushPlatform = 'IOS' | 'ANDROID'

export interface INativePushAdapter {
  resolvePushToken(): Promise<string | null>
  getPermissionSummary(): Promise<'enabled' | 'denied' | 'unavailable'>
}