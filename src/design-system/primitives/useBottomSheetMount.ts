import { useCallback, useEffect, useRef, useState } from 'react'
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'

export const SHEET_CLOSE_SAFETY_MS = 350
export const SHEET_SCROLL_DETENT_RATIO = 0.88

export function useBottomSheetMount(open: boolean, onClose: () => void) {
  const sheetRef = useRef<BottomSheetMethods>(null)
  const [mounted, setMounted] = useState(false)
  const [closing, setClosing] = useState(false)
  const [instanceKey, setInstanceKey] = useState(0)
  const generationRef = useRef(0)
  const closedRef = useRef(true)
  const closingRef = useRef(false)
  const notifiedRef = useRef(false)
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

  const notifyClose = useCallback(() => {
    if (notifiedRef.current) return
    notifiedRef.current = true
    onCloseRef.current()
  }, [])

  const finishClose = useCallback(() => {
    if (closedRef.current || !closingRef.current) return
    closedRef.current = true
    closingRef.current = false
    clearTimer()
    setClosing(false)
    setMounted(false)
    notifyClose()
  }, [clearTimer, notifyClose])

  const requestClose = useCallback(() => {
    if (closedRef.current) return
    if (!closingRef.current) {
      closingRef.current = true
      setClosing(true)
      notifyClose()
      sheetRef.current?.close()
    }
    clearTimer()
    timerRef.current = setTimeout(finishClose, SHEET_CLOSE_SAFETY_MS)
  }, [clearTimer, finishClose, notifyClose])

  const mountFresh = useCallback(() => {
    clearTimer()
    closedRef.current = false
    closingRef.current = false
    notifiedRef.current = false
    setClosing(false)
    generationRef.current += 1
    setInstanceKey((key) => key + 1)
    setMounted(true)
  }, [clearTimer])

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      mountFresh()
    } else if (!open && prevOpenRef.current) {
      requestClose()
    }
    prevOpenRef.current = open
  }, [mountFresh, open, requestClose])

  useEffect(() => () => clearTimer(), [clearTimer])

  return { sheetRef, mounted, closing, instanceKey, generationRef, requestClose, finishClose }
}
