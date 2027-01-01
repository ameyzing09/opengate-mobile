import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { cleanup, render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { ScreenShell } from '@/design-system/primitives/ScreenShell'
import { layoutTokens } from '@/design-system/tokens'
import '@/i18n'

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    Easing: { out: () => ({}), cubic: {} },
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
  }
})

jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn(),
}))

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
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

function shell(scroll: boolean) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>
        <ScreenShell title="New guest pass" scroll={scroll}>
          <Text>Form body</Text>
        </ScreenShell>
      </ThemeProvider>
    </SafeAreaProvider>,
  )
}

function paddingHorizontalOf(node: { props?: { style?: unknown; contentContainerStyle?: unknown }; parent?: unknown } | null): number | undefined {
  let current = node
  while (current) {
    const style = StyleSheet.flatten(current.props?.style as never) as { paddingHorizontal?: number } | undefined
    const content = StyleSheet.flatten(current.props?.contentContainerStyle as never) as
      | { paddingHorizontal?: number }
      | undefined
    if (style?.paddingHorizontal != null) return style.paddingHorizontal
    if (content?.paddingHorizontal != null) return content.paddingHorizontal
    current = (current.parent as typeof current) ?? null
  }
  return undefined
}

describe('ScreenShell content insets', () => {
  afterEach(() => {
    cleanup()
  })

  it('keeps horizontal padding when the body does not scroll', async () => {
    const view = await shell(false)
    expect(paddingHorizontalOf(view.getByText('Form body'))).toBe(layoutTokens.spaceSectionGap)
  })

  it('keeps horizontal padding when the body scrolls', async () => {
    const view = await shell(true)
    expect(paddingHorizontalOf(view.getByText('Form body'))).toBe(layoutTokens.spaceSectionGap)
  })
})
