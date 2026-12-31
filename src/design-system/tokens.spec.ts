import { darkTheme, layoutTokens, lightTheme } from '@/design-system/tokens'

describe('design tokens', () => {
  it('exposes layout geometry on both themes', () => {
    expect(lightTheme.touchTarget).toBe(layoutTokens.touchTarget)
    expect(darkTheme.shellMax).toBe(layoutTokens.shellMax)
    expect(lightTheme.spaceChipGap).toBe(layoutTokens.spaceChipGap)
  })

  it('uses mint-to-peach light and obsidian dark canvases', () => {
    expect(lightTheme.bgCanvas).toBe('#f5f7f2')
    expect(lightTheme.accent).toBe('#1f7068')
    expect(darkTheme.bgCanvas).toBe('#121213')
    expect(darkTheme.accent).toBe('#5cc6b8')
  })

  it('defines semantic status colors', () => {
    for (const theme of [lightTheme, darkTheme]) {
      expect(theme.success.length).toBeGreaterThan(0)
      expect(theme.warning.length).toBeGreaterThan(0)
      expect(theme.danger.length).toBeGreaterThan(0)
    }
  })
})