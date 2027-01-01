import { z } from 'zod'

export const vehicleTypeSchema = z.enum(['TWO_WHEELER', 'FOUR_WHEELER', 'EV', 'OTHER'])

export const vehicleSchema = z.object({
  id: z.string().uuid(),
  displayPlate: z.string(),
  vehicleType: vehicleTypeSchema,
  makeModel: z.string().nullable(),
  stickerNumber: z.string().nullable(),
  wing: z.string().optional(),
  flatNumber: z.string().optional(),
  flatId: z.string().uuid().optional(),
  plateNumber: z.string().optional(),
  isActive: z.boolean().optional(),
  createdAt: z.string().optional(),
})

export const GUARD_VEHICLE_KEYS = [
  'id',
  'displayPlate',
  'vehicleType',
  'makeModel',
  'stickerNumber',
  'wing',
  'flatNumber',
] as const

const OWNER_PII_KEYS = ['ownerName', 'ownerPhone', 'ownerEmail', 'kyc', 'residentName'] as const

export type Vehicle = z.infer<typeof vehicleSchema>
export type VehicleType = z.infer<typeof vehicleTypeSchema>

export function assertGuardVehiclePrivacy(row: Record<string, unknown>): void {
  for (const key of OWNER_PII_KEYS) {
    if (key in row && row[key] !== undefined && row[key] !== null) {
      throw new Error(`Guard vehicle payload must not include ${key}`)
    }
  }
}

export function parseGuardVehicle(raw: unknown): Vehicle {
  const parsed = vehicleSchema.parse(raw)
  assertGuardVehiclePrivacy(raw as Record<string, unknown>)
  return {
    id: parsed.id,
    displayPlate: parsed.displayPlate,
    vehicleType: parsed.vehicleType,
    makeModel: parsed.makeModel,
    stickerNumber: parsed.stickerNumber,
    wing: parsed.wing,
    flatNumber: parsed.flatNumber,
  }
}