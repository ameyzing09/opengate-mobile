import { toCreateGateEntryDto } from '@/core/gate/toCreateGateEntryDto'

const base = {
  clientIdempotencyKey: '11111111-1111-1111-1111-111111111111',
  flatId: 'f1',
  flatNumber: '304',
  wing: 'B',
  entryType: 'VISITOR' as const,
  isOfflineCaptured: false,
  clientCapturedAt: '2026-01-01T00:00:00.000Z',
}

describe('toCreateGateEntryDto', () => {
  it('omits flatNumber, wing, and empty optional strings', () => {
    const dto = toCreateGateEntryDto({
      ...base,
      visitorName: '  ',
      vehicleNumber: '',
      deliveryPartner: 'SWIGGY',
    })
    expect(dto).toEqual({
      clientIdempotencyKey: base.clientIdempotencyKey,
      flatId: base.flatId,
      entryType: 'VISITOR',
      isOfflineCaptured: false,
      clientCapturedAt: base.clientCapturedAt,
    })
    expect(dto).not.toHaveProperty('flatNumber')
    expect(dto).not.toHaveProperty('wing')
    expect(dto).not.toHaveProperty('deliveryPartner')
  })

  it('includes deliveryPartner only for delivery entries', () => {
    const dto = toCreateGateEntryDto({
      ...base,
      entryType: 'DELIVERY',
      deliveryPartner: 'AMAZON',
      visitorName: 'Rider',
    })
    expect(dto.deliveryPartner).toBe('AMAZON')
    expect(dto.visitorName).toBe('Rider')
  })
})