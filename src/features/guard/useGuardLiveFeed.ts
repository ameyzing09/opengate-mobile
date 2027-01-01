import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { mergeGateEntries } from '@/core/gate/mergeGateEntries'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

export function useGuardLiveFeed(active: boolean, refreshNonce = 0) {
  const { gate, gateStream } = useServices()
  const [entries, setEntries] = useState<GateEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const list = await gate.listEntries()
      setEntries(list)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [gate])

  useEffect(() => {
    if (!active) {
      return
    }
    void refresh()
    gateStream.setHandlers({
      onEntryCreated: (entry) => {
        setEntries((prev) => mergeGateEntries([entry], prev))
      },
      onEntryDecided: (entry) => {
        setEntries((prev) =>
          prev.map((row) =>
            row.clientIdempotencyKey === entry.clientIdempotencyKey ? entry : row,
          ),
        )
      },
    })
    gateStream.connect()
    return () => gateStream.disconnect()
  }, [active, gateStream, refresh])

  useEffect(() => {
    if (active && refreshNonce > 0) {
      void refresh()
    }
  }, [active, refresh, refreshNonce])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && active) {
        void refresh()
      }
    })
    return () => sub.remove()
  }, [active, refresh])

  return { entries, loading, error, refresh }
}