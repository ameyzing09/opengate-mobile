import { useCallback, useEffect, useRef, useState } from 'react'
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'

export const SHEET_CLOSE_SAFETY_MS = 350
export const SHEET_SCROLL_DETENT_RATIO = 0.88

export function useBottomSheetMount(open: boolean, onClose: () => void) {
  const sheetRef = useRef<BottomSheetMethods>(null)
  const [mounted, setMounted] = useState(false)
  const [instanceKey, setInstanceKey] = useState(0)
  const closedRef = useRef(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onCloseRef = useRef(onClose)
  const prevOpenRef = useRef(false)
  onCloseRef.current = onClose

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const finishClose = useCallback(() => {
    if (closedRef.current) return
    closedRef.current = true
    clearTimer()
    setMounted(false)
    onCloseRef.current()
  }, [clearTimer])

  const requestClose = useCallback(() => {
    if (closedRef.current) return
    sheetRef.current?.close()
    clearTimer()
    timerRef.current = setTimeout(finishClose, SHEET_CLOSE_SAFETY_MS)
  }, [clearTimer, finishClose])

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      clearTimer()
      closedRef.current = false
      setInstanceKey((key) => key + 1)
      setMounted(true)
    } else if (!open && prevOpenRef.current) {
      requestClose()
    }
    prevOpenRef.current = open
  }, [clearTimer, open, requestClose])

  useEffect(() => () => clearTimer(), [clearTimer])

  return { sheetRef, mounted, instanceKey, requestClose, finishClose }
}
