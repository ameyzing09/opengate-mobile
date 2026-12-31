import type { GateEntry } from '@/core/api/gateSchemas'

export type GateEntryQueuePayload = {
  clientIdempotencyKey: string
  flatId: string
  flatNumber: string
  wing?: string
  entryType: GateEntry['entryType']
  visitorName?: string
  deliveryPartner?: GateEntry['deliveryPartner']
  vehicleNumber?: string
  note?: string
  photoObjectKey?: string
  isOfflineCaptured: boolean
  clientCapturedAt: string
}

export type CreateGateEntryApiBody = {
  clientIdempotencyKey: string
  flatId: string
  entryType: GateEntry['entryType']
  isOfflineCaptured: boolean
  clientCapturedAt: string
  visitorName?: string
  deliveryPartner?: GateEntry['deliveryPartner']
  vehicleNumber?: string
  note?: string
  photoObjectKey?: string
}

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function toCreateGateEntryDto(payload: GateEntryQueuePayload): CreateGateEntryApiBody {
  const body: CreateGateEntryApiBody = {
    clientIdempotencyKey: payload.clientIdempotencyKey,
    flatId: payload.flatId,
    entryType: payload.entryType,
    isOfflineCaptured: payload.isOfflineCaptured,
    clientCapturedAt: payload.clientCapturedAt,
  }
  const visitorName = omitEmpty(payload.visitorName)
  if (visitorName) body.visitorName = visitorName
  const vehicleNumber = omitEmpty(payload.vehicleNumber)
  if (vehicleNumber) body.vehicleNumber = vehicleNumber
  const note = omitEmpty(payload.note)
  if (note) body.note = note
  if (payload.photoObjectKey) body.photoObjectKey = payload.photoObjectKey
  if (payload.entryType === 'DELIVERY' && payload.deliveryPartner) {
    body.deliveryPartner = payload.deliveryPartner
  }
  return body
}