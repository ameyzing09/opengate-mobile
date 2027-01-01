import { useCallback, useEffect, useState } from 'react'
import type { GuestPass } from '@/core/passes/passSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

export function useResidentPasses(active: boolean) {
  const { guestPasses } = useServices()
  const [passes, setPasses] = useState<GuestPass[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const list = await guestPasses.list()
      setPasses(list)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [guestPasses])

  useEffect(() => {
    if (active) {
      void refresh()
    }
  }, [active, refresh])

  return { passes, loading, error, refresh, setPasses }
}