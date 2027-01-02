function groupIndianRupees(rupees: number): string {
  const digits = String(rupees)
  if (digits.length <= 3) return digits
  const lastThree = digits.slice(-3)
  let rest = digits.slice(0, -3)
  const parts: string[] = []
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2))
    rest = rest.slice(0, -2)
  }
  if (rest.length > 0) parts.unshift(rest)
  return `${parts.join(',')},${lastThree}`
}

export function formatInrFromPaise(paise: number): string {
  if (!Number.isFinite(paise)) {
    throw new Error('Paise must be a finite number')
  }
  const truncated = Math.trunc(paise)
  const sign = truncated < 0 ? '-' : ''
  const abs = Math.abs(truncated)
  const rupees = Math.trunc(abs / 100)
  const remainder = abs % 100
  const grouped = groupIndianRupees(rupees)
  if (remainder === 0) return `${sign}₹${grouped}`
  return `${sign}₹${grouped}.${remainder.toString().padStart(2, '0')}`
}
