import React from 'react'
import { render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { HomeQuickActionsBento } from '@/features/resident/HomeQuickActionsBento'
import { HomeStatusCard } from '@/features/resident/HomeStatusCard'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import '@/i18n'

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const icon = () => ReactLib.createElement(View)
  return new Proxy({}, { get: () => icon })
})

jest.mock('@/design-system/primitives/ProgressRing', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return { ProgressRing: () => ReactLib.createElement(View) }
})

async function wrap(node: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 59, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>{node}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

describe('HomeQuickActionsBento', () => {
  const handlers = {
    onGateAlerts: jest.fn(),
    onGuestPasses: jest.fn(),
    onCommunity: jest.fn(),
    onAccountTheme: jest.fn(),
  }

  it('renders four quick-action labels in two rows', async () => {
    const { getByText, getAllByTestId, getByTestId } = await wrap(<HomeQuickActionsBento {...handlers} />)
    expect(getByText('Gate alerts')).toBeTruthy()
    expect(getByText('Guest passes')).toBeTruthy()
    expect(getByText('Community')).toBeTruthy()
    expect(getByText('Account & theme')).toBeTruthy()
    expect(getAllByTestId('home-quick-actions-row')).toHaveLength(2)
    expect(getByTestId('home-quick-actions-grid')).toBeTruthy()
  })
})

describe('HomeStatusCard', () => {
  it('embeds the bento quick actions grid by default', async () => {
    const { getByTestId } = await wrap(
      <HomeStatusCard
        pendingCount={2}
        handledTodayCount={5}
        ringProgress={0.4}
        onGateAlerts={jest.fn()}
        onGuestPasses={jest.fn()}
        onCommunity={jest.fn()}
        onAccountTheme={jest.fn()}
      />,
    )
    expect(getByTestId('home-quick-actions-grid')).toBeTruthy()
  })
})