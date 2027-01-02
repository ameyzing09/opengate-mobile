import { formatInrFromPaise } from '@/core/ledger/formatInrFromPaise'

describe('formatInrFromPaise', () => {
  it('formats zero cleanly without floats', () => {
    expect(formatInrFromPaise(0)).toBe('₹0')
  })

  it('formats whole rupees from exact paise integers', () => {
    expect(formatInrFromPaise(100)).toBe('₹1')
    expect(formatInrFromPaise(125050)).toBe('₹1,250.50')
    expect(formatInrFromPaise(10000000)).toBe('₹1,00,000')
  })

  it('uses Indian grouping for crore-scale amounts', () => {
    expect(formatInrFromPaise(1000000000)).toBe('₹1,00,00,000')
  })
})
