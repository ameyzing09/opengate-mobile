import { parseWrappedList } from '@/core/http/parseWrappedList'
import { wrappedListSchema } from '@/core/http/wrappedListSchema'
import { z } from 'zod'

function unwrapListSource(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw
  }
  const wrapped = wrappedListSchema(z.unknown()).safeParse(raw)
  if (wrapped.success) {
    return wrapped.data.data
  }
  return []
}
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import {
  parseGuardVehicle,
  vehicleSchema,
  type Vehicle,
  type VehicleType,
} from '@/core/vehicles/vehicleSchemas'

export type CreateVehicleInput = {
  plateNumber: string
  vehicleType: VehicleType
  makeModel?: string
}

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function createBody(input: CreateVehicleInput): Record<string, string> {
  const plateNumber = omitEmpty(input.plateNumber)
  if (!plateNumber) {
    throw new Error('Plate number is required')
  }
  const body: Record<string, string> = {
    plateNumber,
    vehicleType: input.vehicleType,
  }
  const makeModel = omitEmpty(input.makeModel)
  if (makeModel) {
    body.makeModel = makeModel
  }
  return body
}

export class VehicleService {
  constructor(private readonly http: IHttpClient) {}

  async search(query: string): Promise<Vehicle[]> {
    const q = query.trim()
    const raw = await this.http.request<unknown>(
      `/api/v1/vehicles/search?q=${encodeURIComponent(q)}`,
    )
    const rows = parseWrappedList(vehicleSchema, raw)
    const source = unwrapListSource(raw)
    return rows.map((row, index) => {
      const origin = source[index] ?? row
      return parseGuardVehicle(origin)
    })
  }

  async listMyFlat(): Promise<Vehicle[]> {
    const raw = await this.http.request<unknown>('/api/v1/vehicles/my-flat')
    return parseWrappedList(vehicleSchema, raw)
  }

  async create(input: CreateVehicleInput): Promise<Vehicle> {
    const raw = await this.http.request<unknown>('/api/v1/vehicles', {
      method: 'POST',
      body: createBody(input),
    })
    return vehicleSchema.parse(raw)
  }

  async remove(vehicleId: string): Promise<void> {
    await this.http.request<unknown>(
      `/api/v1/vehicles/${encodeURIComponent(vehicleId)}`,
      { method: 'DELETE' },
    )
  }
}