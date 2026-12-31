import type { GateEntry } from '@/core/api/gateSchemas'

type CreatePayload = {
  clientIdempotencyKey: string
  flatId: string
  entryType: GateEntry['entryType']
  visitorName?: string
  deliveryPartner?: GateEntry['deliveryPartner']
  vehicleNumber?: string
  note?: string
  photoObjectKey?: string
  isOfflineCaptured: boolean
  clientCapturedAt: string
}

export function buildQueuedGateEntry(
  dto: CreatePayload,
  flat: { wing?: string; flatNumber: string },
): GateEntry {
  const now = new Date().toISOString()
  return {
    id: dto.clientIdempotencyKey,
    clientIdempotencyKey: dto.clientIdempotencyKey,
    flatId: dto.flatId,
    wing: flat.wing,
    flatNumber: flat.flatNumber,
    entryType: dto.entryType,
    status: 'QUEUED_OFFLINE',
    visitorName: dto.visitorName,
    deliveryPartner: dto.deliveryPartner,
    vehicleNumber: dto.vehicleNumber,
    note: dto.note,
    isHighPriority: dto.entryType === 'CHILD_EXIT',
    hasPhoto: Boolean(dto.photoObjectKey),
    isOfflineCaptured: true,
    clientCapturedAt: dto.clientCapturedAt,
    createdAt: now,
  }
}