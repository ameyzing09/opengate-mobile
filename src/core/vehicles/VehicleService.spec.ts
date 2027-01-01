import { VehicleService } from '@/core/vehicles/VehicleService'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'

const vehicleRow = {
  id: '11111111-1111-4111-8111-111111111111',
  displayPlate: 'MH 12 AB 1234',
  vehicleType: 'FOUR_WHEELER' as const,
  makeModel: 'City',
  stickerNumber: 'S-12',
  wing: 'B',
  flatNumber: '304',
}

describe('VehicleService', () => {
  it('URL-encodes search query and strips owner PII from guard hits', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue([
        {
          ...vehicleRow,
          ownerPhone: '+919999999999',
        },
      ]),
    }
    const service = new VehicleService(http)
    await expect(service.search('MH 12')).rejects.toThrow(/ownerPhone/)
    expect(http.request).toHaveBeenCalledWith('/api/v1/vehicles/search?q=MH%2012')
  })

  it('returns privacy-walled guard projection with seven allowed fields', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue([vehicleRow]),
    }
    const service = new VehicleService(http)
    const hits = await service.search('1234')
    expect(Object.keys(hits[0] ?? {})).toEqual([
      'id',
      'displayPlate',
      'vehicleType',
      'makeModel',
      'stickerNumber',
      'wing',
      'flatNumber',
    ])
  })

  it('omits stickerNumber on resident create and propagates 409 duplicate plate', async () => {
    const http: IHttpClient = {
      request: jest
        .fn()
        .mockImplementationOnce((_path, options) => {
          expect(options?.body).toEqual({
            plateNumber: 'MH12AB1234',
            vehicleType: 'TWO_WHEELER',
          })
          return Promise.resolve(vehicleRow)
        })
        .mockRejectedValueOnce(new ApiRequestError('Plate already registered', 409)),
    }
    const service = new VehicleService(http)
    await service.create({ plateNumber: 'MH12AB1234', vehicleType: 'TWO_WHEELER' })
    await expect(
      service.create({ plateNumber: 'MH12AB1234', vehicleType: 'TWO_WHEELER' }),
    ).rejects.toMatchObject({ status: 409 })
  })
})