jest.mock('@/design-system/motion', () => ({
  hapticLight: jest.fn().mockResolvedValue(undefined),
  hapticWarning: jest.fn().mockResolvedValue(undefined),
  hapticMedium: jest.fn().mockResolvedValue(undefined),
  hapticSuccess: jest.fn().mockResolvedValue(undefined),
  hapticSelection: jest.fn().mockResolvedValue(undefined),
  SPRINGS: {},
  TIMING: {},
  LIST_STAGGER: {},
  runSnappy: (v: number) => v,
  runSheet: (v: number) => v,
  runReveal: () => 1,
}))

import type { ReactElement } from 'react'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { ConfirmTapButton } from '@/design-system/primitives/ConfirmTapButton'
import { ThemeProvider } from '@/design-system/ThemeProvider'

async function wrap(ui: ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>)
}

describe('ConfirmTapButton', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('arms on first tap without confirming', async () => {
    const onConfirm = jest.fn()
    const { getByRole } = await wrap(
      <ConfirmTapButton
        label="Deny"
        confirmLabel="Tap again to deny"
        onConfirm={onConfirm}
      />,
    )
    await fireEvent.press(getByRole('button', { name: 'Deny' }))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(getByRole('button', { name: 'Tap again to deny' })).toBeTruthy()
  })

  it('confirms on second tap while armed', async () => {
    const onConfirm = jest.fn()
    const { getByRole } = await wrap(
      <ConfirmTapButton
        label="Deny"
        confirmLabel="Tap again to deny"
        onConfirm={onConfirm}
      />,
    )
    await fireEvent.press(getByRole('button', { name: 'Deny' }))
    await fireEvent.press(getByRole('button', { name: 'Tap again to deny' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('resets to idle after the arm window', async () => {
    const { getByRole } = await wrap(
      <ConfirmTapButton
        label="Deny"
        confirmLabel="Tap again to deny"
        onConfirm={jest.fn()}
      />,
    )
    await fireEvent.press(getByRole('button', { name: 'Deny' }))
    await act(async () => {
      jest.advanceTimersByTime(3600)
    })
    await waitFor(() => {
      expect(getByRole('button', { name: 'Deny' })).toBeTruthy()
    })
  })
})