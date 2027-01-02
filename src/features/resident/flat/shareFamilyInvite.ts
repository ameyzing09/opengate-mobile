import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Share } from 'react-native'
import type { GuestPassSvgHandle } from '@/features/resident/passes/shareGuestPass'

const DATA_URL_TIMEOUT_MS = 1200

async function shareText(title: string, message: string): Promise<void> {
  await Share.share({ title, message })
}

function readSvgBase64(handle: GuestPassSvgHandle): Promise<string | null> {
  const toDataURL = handle.toDataURL
  if (typeof toDataURL !== 'function') return Promise.resolve(null)
  return new Promise((resolve) => {
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        resolve(null)
      }
    }, DATA_URL_TIMEOUT_MS)
    try {
      toDataURL((rawBase64) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(rawBase64)
      })
    } catch {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        resolve(null)
      }
    }
  })
}

export async function shareFamilyInvite(input: {
  inviteId: string
  title: string
  message: string
  dialogTitle: string
  svgRef: GuestPassSvgHandle | null
}): Promise<void> {
  const handle = input.svgRef
  if (!handle?.toDataURL) {
    await shareText(input.title, input.message)
    return
  }
  try {
    const available = await Sharing.isAvailableAsync()
    if (!available) {
      await shareText(input.title, input.message)
      return
    }
    const raw = await readSvgBase64(handle)
    const base64 = raw?.replace(/\s/g, '') ?? ''
    if (!base64) {
      await shareText(input.title, input.message)
      return
    }
    const file = new File(Paths.cache, `opengate-family-${input.inviteId}.png`)
    file.create({ overwrite: true })
    await file.write(base64, { encoding: 'base64' })
    await Sharing.shareAsync(file.uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: input.dialogTitle,
    })
    if (file.exists) file.delete()
  } catch {
    await shareText(input.title, input.message)
  }
}
