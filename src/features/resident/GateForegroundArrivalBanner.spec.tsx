import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { GateForegroundArrivalBanner } from '@/features/resident/GateForegroundArrivalBanner'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { layoutTokens } from '@/design-system/tokens'
import type { GateEntry } from '@/core/api/gateSchemas'
import '@/i18n'

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => ReactLib.createElement(View)
  return new Proxy({}, { get: () => icon })
})

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  const fadeChain = {
    springify: () => fadeChain,
    duration: () => fadeChain,
  }
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    FadeInUp: fadeChain,
    FadeOutUp: fadeChain,
  }
})

const SAFE_TOP = 59

function mockEntry(): GateEntry {
  return {
    id: 'e1',
    clientIdempotencyKey: 'e1',
    flatId: 'f1',
    wing: 'B',
    flatNumber: '304',
    entryType: 'DELIVERY',
    status: 'PENDING',
    visitorName: 'Salman Khan',
    deliveryPartner: 'AMAZON',
    vehicleNumber: null,
    hasPhoto: false,
    isHighPriority: false,
    isOfflineCaptured: false,
    clientCapturedAt: '2026-01-01T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
  }
}

async function renderBanner() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: SAFE_TOP, left: 0, right: 0, bottom: 34 },
      }}
    >
      <ThemeProvider>
        <GateForegroundArrivalBanner entry={mockEntry()} onPress={jest.fn()} onDismiss={jest.fn()} />
      </ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('GateForegroundArrivalBanner', () => {
  it('anchors below the safe area using insets.top plus token spacing', async () => {
    const { getByTestId } = await renderBanner()
    const root = getByTestId('gate-arrival-banner-root')
    const flat = StyleSheet.flatten(root.props.style)
    expect(flat.top).toBe(SAFE_TOP + layoutTokens.spaceControlGap)
    expect(flat.top).not.toBe(0)
  })
})