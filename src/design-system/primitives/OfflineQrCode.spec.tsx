import React from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { OfflineQrCode } from '@/design-system/primitives/OfflineQrCode'
import { buildQrMatrix } from '@/core/qrcode/qrMatrix'

jest.mock('@/design-system/motion', () => ({
  hapticSelection: jest.fn().mockResolvedValue(undefined),
}))

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
}

async function wrap(ui: React.ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

type JsonNode = {
  type?: string
  props?: { x?: number; y?: number; width?: number; height?: number }
  children?: JsonNode[] | null
}

function collectModuleRects(node: unknown, moduleSize: number, out: JsonNode[]): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const child of node) collectModuleRects(child, moduleSize, out)
    return
  }
  const item = node as JsonNode
  if (item.props?.width === moduleSize && typeof item.props.x === 'number') {
    out.push(item)
  }
  if (item.children) collectModuleRects(item.children, moduleSize, out)
}

describe('OfflineQrCode', () => {
  afterEach(() => {
    cleanup()
  })

  it('draws finder modules inside a 4-module quiet zone, never at 0,0', async () => {
    const value = 'OPENGATE:PASS:22222222-2222-4222-8222-222222222222:482913'
    const matrix = buildQrMatrix(value)
    expect(matrix).not.toBeNull()
    const modules = matrix?.length ?? 0
    const size = 160
    const quietModules = 4
    const moduleSize = size / (modules + quietModules * 2)
    const quietMargin = quietModules * moduleSize

    const view = await wrap(
      <OfflineQrCode value={value} size={size} accessibilityLabel="Guest pass QR code" />,
    )

    const moduleRects: JsonNode[] = []
    collectModuleRects(view.toJSON(), moduleSize, moduleRects)
    expect(moduleRects.length).toBeGreaterThan(0)
    for (const node of moduleRects) {
      expect(node.props?.x).toBeGreaterThanOrEqual(quietMargin - 0.001)
      expect(node.props?.y).toBeGreaterThanOrEqual(quietMargin - 0.001)
    }
    expect(moduleRects.some((node) => node.props?.x === 0 && node.props?.y === 0)).toBe(false)
  })

  it('invokes onPress when the QR is tapped', async () => {
    const onPress = jest.fn()
    const view = await wrap(
      <OfflineQrCode
        value="OPENGATE:PASS:22222222-2222-4222-8222-222222222222:482913"
        size={120}
        accessibilityLabel="Guest pass QR code"
        onPress={onPress}
      />,
    )
    const qr = view.getByLabelText('Guest pass QR code')
    expect(qr.props.accessibilityRole).toBe('button')
    await fireEvent.press(qr)
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})
