import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { mergeGateEntries } from '@/core/gate/mergeGateEntries'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { sortPendingGateEntries } from '@/features/resident/sortPendingGateEntries'
import { useServices } from '@/providers/ServicesProvider'

export function useResidentGateFeed(active: boolean) {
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

  const pending = sortPendingGateEntries(entries.filter((e) => e.status === 'PENDING'))

  useEffect(() => {
    if (!active) {
      return
    }
    void refresh()
    gateStream.setHandlers({
      onEntryCreated: (entry) => setEntries((prev) => mergeGateEntries([entry], prev)),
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
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && active) {
        void refresh()
      }
    })
    return () => sub.remove()
  }, [active, refresh])

  return { entries, pending, loading, error, refresh }
}