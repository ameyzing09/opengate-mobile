import { cpSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

const apiDir = process.env.OPENGATE_API_DIR
  ? resolve(process.env.OPENGATE_API_DIR)
  : resolve(root, '../opengate-api')
const uiDir = process.env.OPENGATE_UI_DIR
  ? resolve(process.env.OPENGATE_UI_DIR)
  : resolve(root, '../opengate-ui')

const openapiSrc = join(apiDir, 'openapi.json')
const openapiDst = join(root, 'openapi.json')
if (!existsSync(openapiSrc)) {
  console.error(`Missing OpenAPI spec: ${openapiSrc}`)
  process.exit(1)
}
cpSync(openapiSrc, openapiDst)
console.log(`Copied OpenAPI → ${openapiDst}`)

const gen = spawnSync(
  'pnpm',
  ['exec', 'openapi-typescript', openapiDst, '-o', join(root, 'src/generated/api.d.ts')],
  { cwd: root, stdio: 'inherit', shell: true },
)
if (gen.status !== 0) process.exit(gen.status ?? 1)

const locales = ['en', 'mr', 'hi']
for (const code of locales) {
  const uiPath = join(uiDir, 'src/i18n/locales', `${code}.json`)
  const mobilePath = join(root, 'src/i18n/locales', `${code}.json`)
  if (!existsSync(uiPath)) {
    console.error(`Missing locale: ${uiPath}`)
    process.exit(1)
  }
  const uiJson = JSON.parse(readFileSync(uiPath, 'utf8'))
  let merged = uiJson
  if (existsSync(mobilePath)) {
    const mobileJson = JSON.parse(readFileSync(mobilePath, 'utf8'))
    merged = deepMerge(uiJson, mobileJson)
  }
  writeFileSync(mobilePath, `${JSON.stringify(merged, null, 2)}\n`)
  console.log(`Synced locale ${code}`)
}

function deepMerge(base, override) {
  if (
    base === null ||
    override === null ||
    typeof base !== 'object' ||
    typeof override !== 'object' ||
    Array.isArray(base) ||
    Array.isArray(override)
  ) {
    return override
  }
  const out = { ...base }
  for (const key of Object.keys(override)) {
    if (key === 'mobile' && typeof override.mobile === 'object') {
      out.mobile = {
        ...(typeof out.mobile === 'object' && out.mobile ? out.mobile : {}),
        ...override.mobile,
      }
      continue
    }
    if (key in base && typeof base[key] === 'object' && typeof override[key] === 'object') {
      out[key] = deepMerge(base[key], override[key])
    } else {
      out[key] = override[key]
    }
  }
  return out
}

console.log('Contract + i18n sync complete.')