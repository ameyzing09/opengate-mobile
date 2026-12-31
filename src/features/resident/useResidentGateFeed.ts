import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import type { GateEntry } from '@/core/api/gateSchemas'
import { mergeGateEntries } from '@/core/gate/mergeGateEntries'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { mergeRecentDecidedEntries } from '@/features/resident/mergeRecentDecidedEntries'
import { sortPendingGateEntries } from '@/features/resident/sortPendingGateEntries'
import { useServices } from '@/providers/ServicesProvider'

type GateDecision = 'APPROVED' | 'DENIED' | 'LEAVE_AT_GATE'

type Options = {
  onNewPendingEntry?: (entry: GateEntry) => void
}

export function useResidentGateFeed(options?: Options) {
  const { gate, gateStream } = useServices()
  const [entries, setEntries] = useState<GateEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const entriesRef = useRef(entries)
  const onNewPendingRef = useRef(options?.onNewPendingEntry)
  entriesRef.current = entries
  onNewPendingRef.current = options?.onNewPendingEntry

  const refresh = useCallback(async () => {
    try {
      const list = await gate.listEntries()
      setEntries((prev) => mergeGateEntries(prev, list))
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [gate])

  const pendingEntries = useMemo(
    () => sortPendingGateEntries(entries.filter((e) => e.status === 'PENDING')),
    [entries],
  )

  const recentDecidedEntries = useMemo(() => mergeRecentDecidedEntries(entries), [entries])

  const applyEntry = useCallback((entry: GateEntry) => {
    setEntries((prev) =>
      prev.map((row) => (row.clientIdempotencyKey === entry.clientIdempotencyKey ? entry : row)),
    )
  }, [])

  const decide = useCallback(
    async (entryId: string, status: GateDecision) => {
      const updated = await gate.decide(entryId, status)
      applyEntry(updated)
      return updated
    },
    [applyEntry, gate],
  )

  useEffect(() => {
    void refresh()
    gateStream.setHandlers({
      onEntryCreated: (entry) => {
        const exists = entriesRef.current.some(
          (row) => row.clientIdempotencyKey === entry.clientIdempotencyKey,
        )
        setEntries((prev) => mergeGateEntries([entry], prev))
        if (!exists && entry.status === 'PENDING') {
          onNewPendingRef.current?.(entry)
        }
      },
      onEntryDecided: (entry) => {
        applyEntry(entry)
      },
    })
    gateStream.connect()
    return () => gateStream.disconnect()
  }, [applyEntry, gateStream, refresh])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh()
      }
    })
    return () => sub.remove()
  }, [refresh])

  return {
    entries,
    pending: pendingEntries,
    pendingEntries,
    recentDecidedEntries,
    loading,
    error,
    refresh,
    decide,
  }
}