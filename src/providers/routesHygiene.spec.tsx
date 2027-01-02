import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { act, render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import type { AppServices } from '@/providers/createAppServices'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import '@/i18n'

jest.mock('expo-router', () => ({
  Redirect: () => null,
  Stack: () => null,
  Link: ({ children }: { children?: React.ReactNode }) => children,
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  },
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
  useFocusEffect: (effect: () => void | (() => void)) => {
    effect()
  },
}))

jest.mock('expo-font', () => ({ useFonts: () => [true] as const }))
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }))

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withSpring: (v: number) => v,
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { inOut: () => (t: number) => t, ease: t => t },
  }
})

jest.mock('@/design-system/primitives/AppLoadingScreen', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { AppLoadingScreen: () => <View accessibilityLabel="app-loading" /> }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})

jest.mock('expo-blur', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { BlurView: View }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => ReactLib.createElement(View)
  return new Proxy(
    {},
    { get: () => icon },
  )
})

jest.mock('expo-camera', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    CameraView: View,
    useCameraPermissions: () => [{ granted: false }, jest.fn()],
  }
})

const mockServices: AppServices = {
  sessionStore: {
    loadSocietyConfig: jest.fn().mockResolvedValue(null),
    saveSocietyConfig: jest.fn(),
    loadRefreshToken: jest.fn(),
    saveRefreshToken: jest.fn(),
    clearSession: jest.fn(),
    clearSociety: jest.fn(),
    getAccessToken: () => null,
    setAccessToken: jest.fn(),
    getUser: () => null,
    setUser: jest.fn(),
  },
  auth: {
    getSessionUser: () => null,
    restoreSession: jest.fn().mockResolvedValue(null),
    login: jest.fn(),
    logout: jest.fn().mockResolvedValue(undefined),
    applyLoginTokens: jest.fn(),
    registerPushAfterAuth: jest.fn(),
  },
  onboarding: {
    fetchSocietyInfo: jest.fn(),
    fetchPublicFlatsStructure: jest.fn().mockResolvedValue([]),
    activate: jest.fn(),
    submitRegistrationRequest: jest.fn(),
    redeemGuardProvisionToken: jest.fn(),
    societyConfigFromInfo: jest.fn(),
  },
  push: {
    registerCurrentDevice: jest.fn(),
    unregisterCurrentDevice: jest.fn(),
    getPushPermissionSummary: jest.fn().mockResolvedValue('unavailable'),
  },
  offlineStore: {
    enqueue: jest.fn(),
    listPending: jest.fn(),
    countPending: jest.fn().mockResolvedValue(0),
    markError: jest.fn(),
    removeByKeys: jest.fn(),
    upsertFlats: jest.fn(),
    listFlats: jest.fn(),
    clearFlats: jest.fn(),
  },
  apiClient: { request: jest.fn() },
  networkMonitor: { isOnline: jest.fn(), subscribe: jest.fn() },
  photoCompression: { compressImageForUpload: jest.fn() },
  mediaCache: { resolveAuthenticatedUri: jest.fn(), evict: jest.fn(), clearAll: jest.fn() },
  flatDirectory: {
    refreshDirectory: jest.fn().mockResolvedValue([]),
    listCachedFlats: jest.fn().mockResolvedValue([]),
    listWings: jest.fn().mockResolvedValue([]),
  },
  gate: {
    listEntries: jest.fn().mockResolvedValue([]),
    listPendingForResident: jest.fn().mockResolvedValue([]),
    createEntry: jest.fn(),
    flushOfflineQueue: jest.fn(),
    decide: jest.fn(),
    fetchEntryPhotoUri: jest.fn(),
    evictPhoto: jest.fn(),
    listQueuedEntries: jest.fn().mockResolvedValue([]),
    bindOnlineFlush: jest.fn(() => () => undefined),
  },
  gateStream: {
    setHandlers: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
  },
  guestPasses: { list: jest.fn(), create: jest.fn(), revoke: jest.fn(), verify: jest.fn() },
  dailyHelp: { list: jest.fn(), checkInOut: jest.fn(), listMyFlatLogs: jest.fn() },
  vehicles: {
    search: jest.fn(),
    listMyFlat: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
    remove: jest.fn(),
  },
  notices: { list: jest.fn().mockResolvedValue([]), markRead: jest.fn() },
  polls: { list: jest.fn().mockResolvedValue([]), vote: jest.fn() },
  helpdesk: {
    listTickets: jest.fn().mockResolvedValue([]),
    uploadPhoto: jest.fn(),
    createTicket: jest.fn(),
    cancelTicket: jest.fn(),
    rateTicket: jest.fn(),
    getPhotoUrl: jest.fn(),
    fetchPhotoUri: jest.fn(),
    evictPhoto: jest.fn(),
  },
  amenities: {
    listAmenities: jest.fn().mockResolvedValue([]),
    listBookings: jest.fn().mockResolvedValue([]),
    createBooking: jest.fn(),
    cancelBooking: jest.fn(),
  },
  directory: {
    getMyFlat: jest.fn().mockResolvedValue({
      id: 'flat-1',
      wing: 'B',
      flatNumber: '304',
      occupancyStatus: 'OCCUPIED',
      members: [],
      pets: [],
      emergencyContacts: [],
    }),
    addMember: jest.fn(),
    deleteMember: jest.fn(),
    addPet: jest.fn(),
    deletePet: jest.fn(),
    addEmergencyContact: jest.fn(),
    deleteEmergencyContact: jest.fn(),
  },
  familyInvites: {
    list: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
    revoke: jest.fn(),
  },
  kyc: {
    listLeases: jest.fn().mockResolvedValue([]),
    createLease: jest.fn(),
    listDocuments: jest.fn().mockResolvedValue([]),
    uploadDocument: jest.fn(),
    fetchDocumentUri: jest.fn(),
    evictDocument: jest.fn(),
  },
  ledger: {
    getMyFlatLedger: jest.fn().mockResolvedValue({
      totalBilledPaise: 0,
      totalPaidPaise: 0,
      outstandingPaise: 0,
      bills: [],
      nocs: [],
    }),
    getSummary: jest.fn().mockResolvedValue({
      totalCollectedPaise: 0,
      totalExpensesPaise: 0,
      netBalancePaise: 0,
    }),
    listExpenses: jest.fn().mockResolvedValue([]),
    fetchReceiptUri: jest.fn(),
    evictReceipt: jest.fn(),
  },
  handover: {
    listPublicDocuments: jest.fn().mockResolvedValue([]),
    fetchDocumentUri: jest.fn(),
    evictDocument: jest.fn(),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  ServicesProvider: ({ children }: { children: React.ReactNode }) => children,
  useServices: () => mockServices,
}))

const APP_ROOT = path.join(__dirname, '../../app')

function walkAppFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkAppFiles(full))
      continue
    }
    if (!/\.(tsx?|jsx?)$/.test(entry.name) || /\.spec\.(tsx?|jsx?)$/.test(entry.name)) {
      continue
    }
    out.push(full)
  }
  return out.sort()
}

const appFiles = walkAppFiles(APP_ROOT)

function assertThinResidentRoutes(relatives: string[]) {
  const banned =
    /\b(useState|useEffect|useCallback|useMemo|useServices|fetch\(|axios|XMLHttpRequest)\b/
  for (const relative of relatives) {
    const filePath = path.join(APP_ROOT, relative)
    expect(fs.existsSync(filePath)).toBe(true)
    const text = fs.readFileSync(filePath, 'utf8')
    expect(text).not.toMatch(banned)
    expect(text).toMatch(/export default function/)
    expect(text.split(/\n/).length).toBeLessThanOrEqual(12)
    expect(relative.startsWith('(resident)/')).toBe(true)
  }
  expect(fs.existsSync(path.join(__dirname, '../app'))).toBe(false)
}

function renderRoute(Route: React.ComponentType) {
  return render(
    <SafeAreaProvider>
      <ThemeProvider>
        <Route />
      </ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('Expo Router app/ hygiene', () => {
  it('contains only route modules (no specs or provider files)', () => {
    for (const file of appFiles) {
      const base = path.basename(file)
      expect(base).not.toMatch(/ServicesProvider|createAppServices/)
      expect(file).not.toMatch(/\.spec\./)
    }
    expect(fs.existsSync(path.join(__dirname, '../app'))).toBe(false)
  })

  it('keeps Slice 3A resident routes thin with zero business logic', () => {
    const slice3a = [
      '(resident)/notices-polls.tsx',
      '(resident)/services.tsx',
      '(resident)/raise-ticket.tsx',
      '(resident)/book-amenity.tsx',
    ]
    assertThinResidentRoutes(slice3a)
  })

  it('keeps Slice 3B resident routes thin with zero business logic', () => {
    const slice3b = [
      '(resident)/my-flat.tsx',
      '(resident)/flat-directory-form.tsx',
      '(resident)/add-lease.tsx',
      '(resident)/upload-kyc.tsx',
      '(resident)/accounts-docs.tsx',
    ]
    assertThinResidentRoutes(slice3b)
  })

  it.each(appFiles.map((file) => [path.relative(APP_ROOT, file), file] as const))(
    '%s imports and default-exports a route component',
    (_relative, filePath) => {
      const mod = require(filePath) as { default?: unknown }
      expect(typeof mod.default).toBe('function')
    },
  )
})

describe('Expo Router boot render smoke', () => {
  it.each([
    ['index', '../../app/index'],
    ['bind-society', '../../app/bind-society'],
    ['login', '../../app/login'],
    ['activate', '../../app/activate'],
    ['guard', '../../app/(guard)/index'],
    ['resident', '../../app/(resident)/index'],
    ['account', '../../app/account'],
    ['vehicles', '../../app/(resident)/vehicles'],
    ['create-pass', '../../app/(resident)/create-pass'],
    ['notices-polls', '../../app/(resident)/notices-polls'],
    ['services', '../../app/(resident)/services'],
    ['raise-ticket', '../../app/(resident)/raise-ticket'],
    ['book-amenity', '../../app/(resident)/book-amenity'],
    ['my-flat', '../../app/(resident)/my-flat'],
    ['flat-directory-form', '../../app/(resident)/flat-directory-form'],
    ['add-lease', '../../app/(resident)/add-lease'],
    ['upload-kyc', '../../app/(resident)/upload-kyc'],
    ['accounts-docs', '../../app/(resident)/accounts-docs'],
    ['quick-entry', '../../app/(guard)/quick-entry'],
  ] as const)('mounts %s route', async (_name, modulePath) => {
    const Route = require(modulePath).default as React.ComponentType
    await act(async () => {
      renderRoute(Route)
    })
  })
})