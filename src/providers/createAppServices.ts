import { AuthenticatedMediaCache } from '@/core/adapters/AuthenticatedMediaCache'
import { NativePhotoCompressionService } from '@/core/adapters/NativePhotoCompressionService'
import { NetInfoConnectivityMonitor } from '@/core/adapters/NetInfoConnectivityMonitor'
import { SecureAuthSessionStore } from '@/core/adapters/SecureAuthSessionStore'
import { SqliteOfflineStore } from '@/core/adapters/SqliteOfflineStore'
import { ApiClient } from '@/core/http/ApiClient'
import { AuthService } from '@/core/auth/AuthService'
import { OnboardingService } from '@/core/onboarding/OnboardingService'
import { ExpoNativePushAdapter } from '@/core/adapters/ExpoNativePushAdapter'
import { DevicePushService } from '@/core/notifications/DevicePushService'

export type AppServices = {
  sessionStore: SecureAuthSessionStore
  offlineStore: SqliteOfflineStore
  networkMonitor: NetInfoConnectivityMonitor
  photoCompression: NativePhotoCompressionService
  mediaCache: AuthenticatedMediaCache
  apiClient: ApiClient
  auth: AuthService
  onboarding: OnboardingService
  push: DevicePushService
}

export function createAppServices(): AppServices {
  const sessionStore = new SecureAuthSessionStore()
  const offlineStore = new SqliteOfflineStore()
  const networkMonitor = new NetInfoConnectivityMonitor()
  const photoCompression = new NativePhotoCompressionService()
  const apiClient = new ApiClient({ sessionStore, networkMonitor })
  const mediaCache = new AuthenticatedMediaCache(sessionStore)
  const nativePush = new ExpoNativePushAdapter()
  const push = new DevicePushService({ http: apiClient, nativePush })
  const auth = new AuthService(apiClient, sessionStore, mediaCache, push)
  const onboarding = new OnboardingService(apiClient, auth)
  return {
    sessionStore,
    offlineStore,
    networkMonitor,
    photoCompression,
    mediaCache,
    apiClient,
    auth,
    onboarding,
    push,
  }
}