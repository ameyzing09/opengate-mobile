import React, { useState } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import { Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { BottomSheet } from '@/design-system/primitives/BottomSheet'

const mockCloseSpy = jest.fn()
const mockChangeHandlers: Array<(index: number) => void> = []
let mockLastSheetProps: Record<string, unknown> = {}
let mockMountCount = 0

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native') as typeof import('react-native')
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withSpring: (v: number) => v,
    withTiming: (v: number) => v,
  }
})

jest.mock('@/design-system/motion', () => ({
  SPRINGS: { sheet: { stiffness: 440, damping: 40, mass: 0.9 } },
}))

jest.mock('@gorhom/bottom-sheet', () => {
  const ReactLib = require('react') as typeof import('react')
  const { View } = require('react-native') as typeof import('react-native')
  const BottomSheet = ReactLib.forwardRef(
    (
      props: {
        children?: React.ReactNode
        onChange?: (index: number) => void
        footerComponent?: unknown
      } & Record<string, unknown>,
      ref: React.Ref<{ close: () => void; expand: () => void }>,
    ) => {
      mockMountCount += 1
      mockLastSheetProps = props
      if (props.onChange) mockChangeHandlers.push(props.onChange)
      ReactLib.useImperativeHandle(ref, () => ({
        close: () => {
          mockCloseSpy()
        },
        expand: jest.fn(),
      }))
      return ReactLib.createElement(View, { testID: 'gorhom-sheet' }, props.children)
    },
  )
  BottomSheet.displayName = 'BottomSheet'
  return {
    __esModule: true,
    default: BottomSheet,
    BottomSheetBackdrop: View,
    BottomSheetScrollView: View,
    BottomSheetView: View,
    BottomSheetFooter: ({ children }: { children?: React.ReactNode }) =>
      ReactLib.createElement(View, { testID: 'gorhom-footer-overlay' }, children),
    useBottomSheetSpringConfigs: () => ({}),
  }
})

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
}

async function wrap(ui: React.ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  )
}

function Harness({
  scrollable = false,
  onClose,
}: {
  scrollable?: boolean
  onClose: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Text onPress={() => setOpen(true)}>Open sheet</Text>
      <BottomSheet
        open={open}
        title="Pass sheet"
        onClose={() => {
          onClose()
          setOpen(false)
        }}
        closeAccessibilityLabel="Close"
        scrollable={scrollable}
        footer={<Text>Save vehicle</Text>}
      >
        <Text>Sheet body</Text>
      </BottomSheet>
    </>
  )
}

describe('BottomSheet', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mockCloseSpy.mockClear()
    mockChangeHandlers.length = 0
    mockLastSheetProps = {}
    mockMountCount = 0
  })

  afterEach(() => {
    cleanup()
    jest.useRealTimers()
  })

  it('unmounts when closed and remounts a fresh instance on reopen', async () => {
    const onClose = jest.fn()
    const view = await wrap(<Harness onClose={onClose} />)
    expect(view.queryByTestId('gorhom-sheet')).toBeNull()

    await fireEvent.press(view.getByText('Open sheet'))
    expect(view.getByTestId('gorhom-sheet')).toBeTruthy()
    expect(mockLastSheetProps.index).toBe(0)
    const firstMounts = mockMountCount

    await fireEvent.press(view.getByLabelText('Close'))
    await act(async () => {
      jest.advanceTimersByTime(350)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(view.queryByTestId('gorhom-sheet')).toBeNull()

    await fireEvent.press(view.getByText('Open sheet'))
    expect(view.getByTestId('gorhom-sheet')).toBeTruthy()
    expect(mockMountCount).toBeGreaterThan(firstMounts)
    expect(mockLastSheetProps.index).toBe(0)
  })

  it('invokes onClose from Header × even if the animation callback never fires', async () => {
    const onClose = jest.fn()
    const view = await wrap(<Harness onClose={onClose} />)
    await fireEvent.press(view.getByText('Open sheet'))
    await fireEvent.press(view.getByLabelText('Close'))
    expect(mockCloseSpy).toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    await act(async () => {
      jest.advanceTimersByTime(350)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    await act(async () => {
      jest.advanceTimersByTime(350)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders a normal-flow footer for scrollable sheets without BottomSheetFooter', async () => {
    const view = await wrap(
      <BottomSheet
        open
        scrollable
        title="Vehicles"
        onClose={jest.fn()}
        closeAccessibilityLabel="Close"
        footer={<Text>Save vehicle</Text>}
      >
        <Text>Plate field</Text>
      </BottomSheet>,
    )
    expect(view.getByText('Vehicles')).toBeTruthy()
    expect(view.getByText('Plate field')).toBeTruthy()
    expect(view.getByText('Save vehicle')).toBeTruthy()
    expect(view.queryByTestId('gorhom-footer-overlay')).toBeNull()
    expect(mockLastSheetProps.footerComponent).toBeUndefined()
    expect(mockLastSheetProps.enableDynamicSizing).toBe(false)
    expect(mockLastSheetProps.snapPoints).toEqual([expect.any(Number)])
  })
})
