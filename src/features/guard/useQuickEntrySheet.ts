import { useEffect, useMemo, useState } from 'react'
import type { FlatDirectoryItem } from '@/core/api/gateSchemas'
import type { GateEntry } from '@/core/api/gateSchemas'
import { getApiErrorMessage } from '@/core/http/apiErrorMessage'
import { useServices } from '@/providers/ServicesProvider'

export type QuickEntryType = GateEntry['entryType']

const PARTNERS = ['SWIGGY', 'AMAZON', 'BLINKIT', 'ZOMATO', 'OTHER'] as const

export function useQuickEntrySheet(open: boolean, onLogged: (entry: GateEntry) => void) {
  const { flatDirectory, gate } = useServices()
  const [entryType, setEntryType] = useState<QuickEntryType>('VISITOR')
  const [wing, setWing] = useState<string | undefined>()
  const [flats, setFlats] = useState<FlatDirectoryItem[]>([])
  const [flat, setFlat] = useState<FlatDirectoryItem | null>(null)
  const [visitorName, setVisitorName] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [partner, setPartner] = useState<(typeof PARTNERS)[number]>('SWIGGY')
  const [photoUri, setPhotoUri] = useState<string | undefined>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    void flatDirectory.refreshDirectory().then(setFlats)
  }, [flatDirectory, open])

  const wings = useMemo(() => [...new Set(flats.map((f) => f.wing))].sort(), [flats])
  const visibleFlats = useMemo(
    () => flats.filter((f) => (wing ? f.wing === wing : true)).sort((a, b) => a.flatNumber.localeCompare(b.flatNumber)),
    [flats, wing],
  )

  const submit = async () => {
    if (!flat) return
    setLoading(true)
    setError(null)
    try {
      const entry = await gate.createEntry(
        {
          flatId: flat.flatId,
          flatNumber: flat.flatNumber,
          wing: flat.wing,
          entryType,
          visitorName: visitorName.trim() || undefined,
          deliveryPartner: entryType === 'DELIVERY' ? partner : undefined,
          vehicleNumber: vehicle.trim() || undefined,
        },
        photoUri,
      )
      onLogged(entry)
      setVisitorName('')
      setVehicle('')
      setPhotoUri(undefined)
      setFlat(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return {
    entryType,
    setEntryType,
    wings,
    wing,
    setWing,
    visibleFlats,
    flat,
    setFlat,
    visitorName,
    setVisitorName,
    vehicle,
    setVehicle,
    partner,
    setPartner,
    partners: PARTNERS,
    photoUri,
    setPhotoUri,
    loading,
    error,
    submit,
    canSubmit: Boolean(flat),
  }
}