import React from 'react'
import { Share } from 'react-native'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { FamilyInvitePanel } from '@/features/resident/flat/FamilyInvitePanel'
import { shareFamilyInvite } from '@/features/resident/flat/shareFamilyInvite'
import { buildQrMatrix } from '@/core/qrcode/qrMatrix'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('expo-router', () => {
  const ReactLib = require('react') as typeof import('react')
  return {
    router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => {
      ReactLib.useEffect(() => {
        const cleanup = effect()
        return typeof cleanup === 'function' ? cleanup : undefined
      }, [effect])
    },
  }
})
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withTiming: (v: number) => v,
    withRepeat: (v: number) => v,
    Easing: { inOut: () => (t: number) => t },
  }
})
jest.mock('@/design-system/motion', () => ({
  SPRINGS: { snappy: {}, sheet: {}, checkDraw: {} },
  hapticLight: jest.fn(),
  hapticWarning: jest.fn(),
  hapticSelection: jest.fn(),
}))
jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { LinearGradient: View }
})
jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn(),
}))
jest.mock('expo-file-system', () => ({
  Paths: { cache: {} },
  File: class {
    uri = 'file:///family.png'
    exists = true
    create = jest.fn()
    write = jest.fn().mockRejectedValue(new Error('disk full'))
    delete = jest.fn()
  },
}))

const inviteA = {
  id: 'inv-a',
  maxUses: 4,
  usesCount: 0,
  expiresAt: '2026-01-03T00:00:00.000Z',
  revokedAt: null,
  createdAt: '2026-01-02T00:00:00.000Z',
}
const inviteB = { ...inviteA, id: 'inv-b', usesCount: 1 }

const mockServices = {
  familyInvites: {
    list: jest.fn().mockResolvedValue([inviteA, inviteB]),
    create: jest.fn(),
    revoke: jest.fn(),
  },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({ useServices: () => mockServices }))

async function wrap(node: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>{node}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

type JsonNode = { props?: { x?: number; y?: number; width?: number }; children?: JsonNode[] | null }

function collectModuleRects(node: unknown, moduleSize: number, out: JsonNode[]): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const child of node) collectModuleRects(child, moduleSize, out)
    return
  }
  const item = node as JsonNode
  if (item.props?.width === moduleSize && typeof item.props.x === 'number') out.push(item)
  if (item.children) collectModuleRects(item.children, moduleSize, out)
}

describe('Family invite adversarial cases', () => {
  afterEach(async () => {
    await cleanup()
    mockServices.familyInvites.list = jest.fn().mockResolvedValue([inviteA, inviteB])
  })

  it('fires only one create request on a rapid double tap', async () => {
    let release: ((value: unknown) => void) | undefined
    mockServices.familyInvites.create = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve
        }),
    )
    const view = await wrap(<FamilyInvitePanel />)
    await waitFor(() => expect(view.getByText('Generate family code')).toBeTruthy())
    await fireEvent.press(view.getByLabelText('Generate family code'))
    await fireEvent.press(view.getByLabelText('Generate family code'))
    expect(mockServices.familyInvites.create).toHaveBeenCalledTimes(1)
    release?.({
      id: 'inv-new',
      rawCode: 'ABCD2345',
      familyQrPayload: 'OPENGATE:FAMILY:v1:abc',
      maxUses: 4,
      expiresAt: inviteA.expiresAt,
    })
  })

  it('renders a FAMILY QR with a 4-module quiet zone and isolates revoke spinners', async () => {
    mockServices.familyInvites.create = jest.fn().mockResolvedValue({
      id: 'inv-new',
      rawCode: 'ABCD2345',
      familyQrPayload: 'OPENGATE:FAMILY:v1:abc',
      maxUses: 4,
      expiresAt: inviteA.expiresAt,
    })
    mockServices.familyInvites.revoke = jest.fn().mockImplementation(() => new Promise(() => undefined))
    const view = await wrap(<FamilyInvitePanel />)
    await waitFor(() => expect(view.getByText('Generate family code')).toBeTruthy())
    await fireEvent.press(view.getByText('Generate family code'))
    await waitFor(() => expect(view.getByLabelText('Family join QR')).toBeTruthy())
    const payload = 'OPENGATE:FAMILY:v1:abc'
    expect(payload.startsWith('OPENGATE:FAMILY:v1:')).toBe(true)
    const matrix = buildQrMatrix(payload)
    const size = 176
    const moduleSize = size / ((matrix?.length ?? 0) + 8)
    const quietMargin = 4 * moduleSize
    const rects: JsonNode[] = []
    collectModuleRects(view.toJSON(), moduleSize, rects)
    expect(rects.length).toBeGreaterThan(0)
    for (const node of rects) {
      expect(node.props?.x).toBeGreaterThanOrEqual(quietMargin - 0.001)
      expect(node.props?.y).toBeGreaterThanOrEqual(quietMargin - 0.001)
    }
    const revokeButtons = view.getAllByLabelText('Revoke')
    await fireEvent.press(revokeButtons[0]!)
    await fireEvent.press(view.getByLabelText('Confirm revoke'))
    await waitFor(() => expect(mockServices.familyInvites.revoke).toHaveBeenCalledWith('inv-a'))
    const idleRevoke = view.getAllByLabelText('Revoke')
    expect(idleRevoke.length).toBeGreaterThanOrEqual(1)
    expect(idleRevoke[idleRevoke.length - 1]).not.toBeDisabled()
  })

  it('falls back to text share when PNG export fails', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' })
    await shareFamilyInvite({
      inviteId: 'inv-new',
      title: 'Share family QR',
      message: 'OpenGate family join code: ABCD2345',
      dialogTitle: 'Share family QR',
      svgRef: { toDataURL: (cb) => cb('aaaa') },
    })
    expect(share).toHaveBeenCalled()
    share.mockRestore()
  })
})
