import React from 'react'
import { StyleSheet } from 'react-native'
import { Text } from 'react-native'
import { cleanup, render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { PillInput } from '@/design-system/primitives/PillInput'
import { BottomSheetPillInput } from '@/design-system/primitives/BottomSheetPillInput'
import { GuardVerifyOtpPanel } from '@/features/guard/tools/GuardVerifyOtpPanel'
import type { AppServices } from '@/providers/createAppServices'
import '@/i18n'

jest.mock('@gorhom/bottom-sheet', () => {
  const { TextInput } = require('react-native') as typeof import('react-native')
  return { BottomSheetTextInput: TextInput }
})

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withSequence: (...args: number[]) => args[args.length - 1],
    withTiming: (v: number) => v,
  }
})

jest.mock('@/design-system/motion', () => ({
  hapticWarning: jest.fn(),
}))

jest.mock('expo-camera', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return { CameraView: View, useCameraPermissions: () => [{ granted: false }, jest.fn()] }
})

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  return new Proxy({}, { get: () => () => ReactLib.createElement(View) })
})

const mockServices = {
  flatDirectory: { refreshDirectory: jest.fn().mockResolvedValue([]) },
  guestPasses: { verify: jest.fn() },
} as unknown as AppServices

jest.mock('@/providers/ServicesProvider', () => ({
  useServices: () => mockServices,
}))

function letterSpacingOf(style: unknown): number | undefined {
  const flat = StyleSheet.flatten(style as never) as { letterSpacing?: number }
  return flat.letterSpacing
}

describe('PillInput letter spacing', () => {
  afterEach(() => {
    cleanup()
  })

  it('keeps empty placeholder letterSpacing at 0', async () => {
    const view = await render(
      <ThemeProvider>
        <PillInput
          accessibilityLabel="Phone, email or ID"
          placeholder="Phone, email or ID"
          value=""
          onChangeText={jest.fn()}
        />
      </ThemeProvider>,
    )
    expect(letterSpacingOf(view.getByLabelText('Phone, email or ID').props.style)).toBe(0)
  })

  it('does not set letterSpacing on a secure password placeholder', async () => {
    const view = await render(
      <ThemeProvider>
        <PillInput
          accessibilityLabel="Password or gate PIN"
          placeholder="Password or gate PIN"
          value=""
          onChangeText={jest.fn()}
          secureTextEntry
        />
      </ThemeProvider>,
    )
    expect(letterSpacingOf(view.getByLabelText('Password or gate PIN').props.style)).toBeUndefined()
  })

  it('applies letterSpacing 0 after a secure field is revealed', async () => {
    const view = await render(
      <ThemeProvider>
        <PillInput
          accessibilityLabel="Password or gate PIN"
          placeholder="Password or gate PIN"
          value=""
          onChangeText={jest.fn()}
          secureTextEntry
        />
      </ThemeProvider>,
    )
    await view.rerender(
      <ThemeProvider>
        <PillInput
          accessibilityLabel="Password or gate PIN"
          placeholder="Password or gate PIN"
          value=""
          onChangeText={jest.fn()}
          secureTextEntry={false}
        />
      </ThemeProvider>,
    )
    expect(letterSpacingOf(view.getByLabelText('Password or gate PIN').props.style)).toBe(0)
  })

  it('keeps BottomSheetPillInput empty placeholder letterSpacing at 0', async () => {
    const view = await render(
      <ThemeProvider>
        <BottomSheetPillInput
          accessibilityLabel="Visitor name"
          placeholder="Visitor name"
          value=""
          onChangeText={jest.fn()}
        />
      </ThemeProvider>,
    )
    expect(letterSpacingOf(view.getByLabelText('Visitor name').props.style)).toBe(0)
  })

  it('does not apply OTP tracking while the placeholder is visible', async () => {
    const view = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 59, left: 0, right: 0, bottom: 0 },
        }}
      >
        <ThemeProvider>
          <GuardVerifyOtpPanel onVerified={jest.fn()} />
        </ThemeProvider>
      </SafeAreaProvider>,
    )
    expect(letterSpacingOf(view.getByLabelText('6-digit OTP').props.style) ?? 0).toBe(0)
  })

  it('keeps single-line PillInput paddingVertical at 0 with or without trailing', async () => {
    const plain = await render(
      <ThemeProvider>
        <PillInput
          accessibilityLabel="Phone, email or ID"
          placeholder="Phone, email or ID"
          value=""
          onChangeText={jest.fn()}
        />
      </ThemeProvider>,
    )
    const plainInput = plain.getByLabelText('Phone, email or ID')
    const plainWrap = StyleSheet.flatten(plainInput.parent?.props.style) as {
      paddingVertical?: number
      minHeight?: number
    }
    const plainField = StyleSheet.flatten(plainInput.props.style) as {
      paddingVertical?: number
      minHeight?: number
    }
    expect(plainWrap.paddingVertical).toBe(0)
    expect(plainWrap.minHeight).toBe(44)
    expect(plainField.paddingVertical).toBe(0)
    expect(plainField.minHeight).toBe(44)

    const withTrailing = await render(
      <ThemeProvider>
        <PillInput
          accessibilityLabel="Password or gate PIN"
          placeholder="Password or gate PIN"
          value=""
          onChangeText={jest.fn()}
          trailing={<Text>Show</Text>}
        />
      </ThemeProvider>,
    )
    const trailingInput = withTrailing.getByLabelText('Password or gate PIN')
    const trailingWrap = StyleSheet.flatten(trailingInput.parent?.props.style) as {
      paddingVertical?: number
      minHeight?: number
    }
    expect(trailingWrap.paddingVertical).toBe(0)
    expect(trailingWrap.minHeight).toBe(44)
  })
})
