import fs from 'node:fs'
import path from 'node:path'

const SRC = path.join(__dirname, '../..', 'src')

function walkSrc(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkSrc(full))
      continue
    }
    if (!/\.(tsx?|jsx?)$/.test(entry.name)) continue
    out.push(full)
  }
  return out.sort()
}

const srcFiles = walkSrc(SRC)

function isTestFile(file: string): boolean {
  return /\.(spec|test)\.(tsx?|jsx?)$/.test(file)
}

function rel(file: string): string {
  return path.relative(SRC, file).replace(/\\/g, '/')
}

function featuresRel(file: string): string | null {
  const r = rel(file)
  return r.startsWith('features/') ? r : null
}

describe('UI hygiene (sheets, spacing, tokens)', () => {
  it('never mounts sheets inside feature Tab or Panel routes', () => {
    const violations: string[] = []
    for (const file of srcFiles) {
      const featurePath = featuresRel(file)
      if (!featurePath) continue
      if (!/(Tab|Panel)\.tsx$/.test(featurePath) || isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      const mountsSheet =
        /<BottomSheet[\s/>]/.test(text) || /<[A-Z][A-Za-z0-9]*Sheet[\s/>]/.test(text)
      if (mountsSheet) {
        violations.push(`${featurePath}: mounts a sheet inside Tab/Panel`)
      }
    }
    expect(violations).toEqual([])
  })

  it('never passes snapPoints to sheets from features or AccountSheet', () => {
    const violations: string[] = []
    for (const file of srcFiles) {
      if (isTestFile(file)) continue
      const r = rel(file)
      if (!r.startsWith('features/') && r !== 'design-system/primitives/AccountSheet.tsx') continue
      const text = fs.readFileSync(file, 'utf8')
      if (/snapPoints=\{/.test(text)) {
        violations.push(r)
      }
    }
    expect(violations).toEqual([])
  })

  it('never nests vertical ScrollView inside feature sheets', () => {
    const violations: string[] = []
    for (const file of srcFiles) {
      const featurePath = featuresRel(file)
      if (!featurePath || !/Sheet\.tsx$/.test(featurePath) || isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      const scrollTags = [...text.matchAll(/<ScrollView\b([^>]*)>/g)]
      for (const match of scrollTags) {
        const attrs = match[1] ?? ''
        if (!/\bhorizontal\b/.test(attrs)) {
          violations.push(`${featurePath}: nested vertical ScrollView`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('BottomSheet primitive does not pass bottomInset to gorhom', () => {
    const sheetPath = path.join(SRC, 'design-system/primitives/BottomSheet.tsx')
    const text = fs.readFileSync(sheetPath, 'utf8')
    expect(text).not.toMatch(/bottomInset=\{/)
  })

  it('features avoid raw hex color literals', () => {
    const violations: string[] = []
    const hex = /#[0-9a-fA-F]{3,8}\b/
    for (const file of srcFiles) {
      const featurePath = featuresRel(file)
      if (!featurePath || isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      if (hex.test(text)) violations.push(featurePath)
    }
    expect(violations).toEqual([])
  })

  it('source avoids any-casts and lint suppression without linked rationale', () => {
    const violations: string[] = []
    const banned = /: any\b|as any\b|@ts-ignore|@ts-expect-error|eslint-disable/
    for (const file of srcFiles) {
      if (isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      if (banned.test(text)) violations.push(rel(file))
    }
    expect(violations).toEqual([])
  })

  it('respects file line limits in primitives, core, and features', () => {
    const violations: string[] = []
    for (const file of srcFiles) {
      if (isTestFile(file)) continue
      const r = rel(file)
      const lines = fs.readFileSync(file, 'utf8').split(/\n/).length
      if (r.startsWith('design-system/primitives/') && lines > 150) {
        violations.push(`${r}: ${lines} lines (max 150)`)
      } else if ((r.startsWith('core/') || r.startsWith('features/')) && lines > 200) {
        violations.push(`${r}: ${lines} lines (max 200)`)
      }
    }
    expect(violations).toEqual([])
  })
})