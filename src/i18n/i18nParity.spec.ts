import en from '@/i18n/locales/en.json'
import mr from '@/i18n/locales/mr.json'
import hi from '@/i18n/locales/hi.json'

function leafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = []
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...leafKeys(value as Record<string, unknown>, path))
    } else {
      keys.push(path)
    }
  }
  return keys.sort()
}

describe('i18n parity', () => {
  const enKeys = leafKeys(en as Record<string, unknown>)
  const mrKeys = leafKeys(mr as Record<string, unknown>)
  const hiKeys = leafKeys(hi as Record<string, unknown>)

  it('matches EN/MR/HI leaf keys', () => {
    expect(mrKeys).toEqual(enKeys)
    expect(hiKeys).toEqual(enKeys)
  })
})