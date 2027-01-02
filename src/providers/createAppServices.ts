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
import { FlatDirectoryCacheService } from '@/core/gate/FlatDirectoryCacheService'
import { GateService } from '@/core/gate/GateService'
import { GateStreamService } from '@/core/gate/GateStreamService'
import { GuestPassService } from '@/core/passes/GuestPassService'
import { DailyHelpService } from '@/core/daily-help/DailyHelpService'
import { VehicleService } from '@/core/vehicles/VehicleService'
import { NoticesService } from '@/core/notices/NoticesService'
import { PollsService } from '@/core/polls/PollsService'
import { HelpdeskService } from '@/core/helpdesk/HelpdeskService'
import { AmenityService } from '@/core/amenities/AmenityService'
import { DirectoryService } from '@/core/directory/DirectoryService'
import { FamilyInviteService } from '@/core/onboarding/FamilyInviteService'
import { KycService } from '@/core/kyc/KycService'
import { LedgerService } from '@/core/ledger/LedgerService'
import { HandoverService } from '@/core/handover/HandoverService'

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
  flatDirectory: FlatDirectoryCacheService
  gate: GateService
  gateStream: GateStreamService
  guestPasses: GuestPassService
  dailyHelp: DailyHelpService
  vehicles: VehicleService
  notices: NoticesService
  polls: PollsService
  helpdesk: HelpdeskService
  amenities: AmenityService
  directory: DirectoryService
  familyInvites: FamilyInviteService
  kyc: KycService
  ledger: LedgerService
  handover: HandoverService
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
  const flatDirectory = new FlatDirectoryCacheService(apiClient, offlineStore, networkMonitor)
  const gate = new GateService(
    apiClient,
    offlineStore,
    networkMonitor,
    sessionStore,
    photoCompression,
    mediaCache,
  )
  const gateStream = new GateStreamService(sessionStore)
  const guestPasses = new GuestPassService(apiClient)
  const dailyHelp = new DailyHelpService(apiClient)
  const vehicles = new VehicleService(apiClient)
  const notices = new NoticesService(apiClient)
  const polls = new PollsService(apiClient)
  const helpdesk = new HelpdeskService(
    apiClient,
    photoCompression,
    sessionStore,
    mediaCache,
  )
  const amenities = new AmenityService(apiClient)
  const directory = new DirectoryService(apiClient)
  const familyInvites = new FamilyInviteService(apiClient)
  const kyc = new KycService(apiClient, sessionStore, mediaCache)
  const ledger = new LedgerService(apiClient, sessionStore, mediaCache)
  const handover = new HandoverService(apiClient, sessionStore, mediaCache)
  gate.bindOnlineFlush()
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
    flatDirectory,
    gate,
    gateStream,
    guestPasses,
    dailyHelp,
    vehicles,
    notices,
    polls,
    helpdesk,
    amenities,
    directory,
    familyInvites,
    kyc,
    ledger,
    handover,
  }
}