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
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useLocalSearchParams: () => ({}),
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

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => ReactLib.createElement(View)
  return new Proxy(
    {},
    { get: () => icon },
  )
})

jest.mock('@gorhom/bottom-sheet', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: View,
    BottomSheetBackdrop: View,
    BottomSheetScrollView: View,
    BottomSheetView: View,
    BottomSheetFooter: View,
    useBottomSheetSpringConfigs: () => ({}),
  }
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
  flatDirectory: { refreshDirectory: jest.fn(), listCachedFlats: jest.fn(), listWings: jest.fn() },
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
  vehicles: { search: jest.fn(), listMyFlat: jest.fn(), create: jest.fn(), remove: jest.fn() },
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
  ] as const)('mounts %s route', async (_name, modulePath) => {
    const Route = require(modulePath).default as React.ComponentType
    await act(async () => {
      renderRoute(Route)
    })
  })
})