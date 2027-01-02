import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.join(__dirname, '../..')
const SRC = path.join(ROOT, 'src')
const APP = path.join(ROOT, 'app')

function walkFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkFiles(full))
      continue
    }
    if (!/\.(tsx?|jsx?)$/.test(entry.name)) continue
    out.push(full)
  }
  return out.sort()
}

const srcFiles = walkFiles(SRC)
const appFiles = walkFiles(APP)
const codeFiles = [...srcFiles, ...appFiles]

function isTestFile(file: string): boolean {
  return /\.(spec|test)\.(tsx?|jsx?)$/.test(file)
}

function relSrc(file: string): string {
  return path.relative(SRC, file).replace(/\\/g, '/')
}

function relRoot(file: string): string {
  return path.relative(ROOT, file).replace(/\\/g, '/')
}

function featuresRel(file: string): string | null {
  const r = relSrc(file)
  return r.startsWith('features/') ? r : null
}

describe('UI hygiene (screens, tokens, zero bottom sheets)', () => {
  it('has zero banned sheet-library references in package.json, app, or src', () => {
    const banned = ['@gorhom', 'bottom-sheet'].join('/')
    const pkg = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')
    expect(pkg.includes(banned)).toBe(false)
    const violations: string[] = []
    for (const file of codeFiles) {
      const text = fs.readFileSync(file, 'utf8')
      if (text.includes(banned)) {
        violations.push(relRoot(file))
      }
    }
    expect(violations).toEqual([])
  })

  it('has zero *Sheet.tsx files under src', () => {
    const sheets = srcFiles.filter((file) => /Sheet\.tsx$/.test(file)).map(relSrc)
    expect(sheets).toEqual([])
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

  it('features avoid hardcoded touch-target magic literal 44', () => {
    const violations: string[] = []
    const magic = /\b(?:minHeight|minWidth|height|width)\s*:\s*44\b/
    for (const file of srcFiles) {
      const featurePath = featuresRel(file)
      if (!featurePath || isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      if (magic.test(text)) violations.push(featurePath)
    }
    expect(violations).toEqual([])
  })

  it('features never render bare Loading... strings', () => {
    const violations: string[] = []
    for (const file of srcFiles) {
      const featurePath = featuresRel(file)
      if (!featurePath || isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      if (text.includes('Loading...')) violations.push(featurePath)
    }
    expect(violations).toEqual([])
  })

  it('core modules never import React or React Native UI', () => {
    const violations: string[] = []
    const uiNames = new Set([
      'View',
      'Text',
      'Pressable',
      'ScrollView',
      'Modal',
      'StyleSheet',
      'Image',
      'TextInput',
      'ActivityIndicator',
      'FlatList',
      'SectionList',
      'TouchableOpacity',
      'KeyboardAvoidingView',
    ])
    for (const file of srcFiles) {
      const r = relSrc(file)
      if (!r.startsWith('core/') || isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      if (/from\s+['"]react['"]/.test(text) || /from\s+['"]react\//.test(text)) {
        violations.push(`${r}: react`)
      }
      const rnImport = text.match(/import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"]react-native['"]/)
      if (/from\s+['"]react-native['"]/.test(text) && !rnImport) {
        violations.push(`${r}: react-native`)
        continue
      }
      if (!rnImport) continue
      const imported = rnImport[1]
        .split(',')
        .map((part) => part.trim().split(/\s+as\s+/)[0]?.replace(/^type\s+/, '') ?? '')
        .filter((name) => name.length > 0)
      if (imported.some((name) => uiNames.has(name))) {
        violations.push(`${r}: react-native UI`)
      }
    }
    expect(violations).toEqual([])
  })

  it('source and app avoid any-casts and lint suppression without linked rationale', () => {
    const violations: string[] = []
    const banned = /: any\b|as any\b|@ts-ignore|@ts-expect-error|eslint-disable/
    for (const file of codeFiles) {
      if (isTestFile(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      if (banned.test(text)) violations.push(relRoot(file))
    }
    expect(violations).toEqual([])
  })

  it('respects file line limits in primitives, core, and features', () => {
    const violations: string[] = []
    for (const file of srcFiles) {
      if (isTestFile(file)) continue
      const r = relSrc(file)
      const lines = fs.readFileSync(file, 'utf8').split(/\n/).length
      if (r.startsWith('design-system/primitives/') && lines > 150) {
        violations.push(`${r}: ${lines} lines (max 150)`)
      } else if ((r.startsWith('core/') || r.startsWith('features/')) && lines > 200) {
        violations.push(`${r}: ${lines} lines (max 200)`)
      }
    }
    expect(violations).toEqual([])
  })

  it('keeps Slice 3B production files inside the same hygiene gates', () => {
    const slice3b = [
      'core/directory/DirectoryService.ts',
      'core/directory/directorySchemas.ts',
      'core/onboarding/FamilyInviteService.ts',
      'core/kyc/KycService.ts',
      'core/kyc/kycUpload.ts',
      'core/kyc/kycSchemas.ts',
      'core/ledger/LedgerService.ts',
      'core/ledger/ledgerSchemas.ts',
      'core/ledger/formatInrFromPaise.ts',
      'core/handover/HandoverService.ts',
      'core/handover/handoverSchemas.ts',
      'core/http/parseListPayload.ts',
      'features/resident/shared/AuthenticatedDocumentModal.tsx',
      'features/resident/flat/MyFlatKycScreen.tsx',
      'features/resident/flat/FlatDirectoryPanel.tsx',
      'features/resident/flat/FlatDirectoryFormScreen.tsx',
      'features/resident/flat/FlatDirectoryItemCard.tsx',
      'features/resident/flat/FamilyInvitePanel.tsx',
      'features/resident/flat/FamilyInviteQrModal.tsx',
      'features/resident/flat/shareFamilyInvite.ts',
      'features/resident/flat/TenantKycPanel.tsx',
      'features/resident/flat/AddLeaseScreen.tsx',
      'features/resident/flat/UploadKycScreen.tsx',
      'features/resident/flat/kycFilePick.ts',
      'features/resident/accounts/AccountsDocsScreen.tsx',
      'features/resident/accounts/MyDuesPanel.tsx',
      'features/resident/accounts/SocietyFinancesPanel.tsx',
      'features/resident/accounts/SocietyDocsPanel.tsx',
    ]
    const hex = /#[0-9a-fA-F]{3,8}\b/
    const magic = /\b(?:minHeight|minWidth|height|width)\s*:\s*44\b/
    const banned = /: any\b|as any\b|@ts-ignore|@ts-expect-error|eslint-disable/
    const sheetLib = ['@gorhom', 'bottom-sheet'].join('/')
    for (const relative of slice3b) {
      const file = path.join(SRC, relative)
      expect(fs.existsSync(file)).toBe(true)
      const text = fs.readFileSync(file, 'utf8')
      const lines = text.split(/\n/).length
      expect(lines).toBeLessThanOrEqual(relative.startsWith('design-system/primitives/') ? 150 : 200)
      expect(text.includes(sheetLib)).toBe(false)
      expect(/Sheet\.tsx$/.test(relative)).toBe(false)
      expect(banned.test(text)).toBe(false)
      expect(text.includes('Loading...')).toBe(false)
      if (relative.startsWith('features/')) {
        expect(hex.test(text)).toBe(false)
        expect(magic.test(text)).toBe(false)
      }
      if (relative.startsWith('core/')) {
        expect(/from\s+['"]react['"]/.test(text)).toBe(false)
        expect(/from\s+['"]react-native['"]/.test(text)).toBe(false)
      }
    }
  })
})
