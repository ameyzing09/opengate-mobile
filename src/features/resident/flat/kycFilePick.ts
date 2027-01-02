import { File } from 'expo-file-system'
import * as DocumentPicker from 'expo-document-picker'
import { KYC_ALLOWED_MIME, type KycMime } from '@/core/kyc/kycSchemas'

export type PickedKycFile = {
  uri: string
  fileName: string
  mimeType: string
  sizeBytes: number
}

function mimeFromName(name: string): string {
  const lower = name.toLowerCase()
  if (lower.endsWith('.pdf')) return 'application/pdf'
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  return 'application/octet-stream'
}

export function isAllowedKycMime(mime: string): mime is KycMime {
  return (KYC_ALLOWED_MIME as readonly string[]).includes(mime)
}

export async function pickKycDocument(): Promise<PickedKycFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...KYC_ALLOWED_MIME],
    copyToCacheDirectory: true,
    multiple: false,
  })
  if (result.canceled || !result.assets[0]) return null
  const asset = result.assets[0]
  const mimeType = asset.mimeType && asset.mimeType.length > 0 ? asset.mimeType : mimeFromName(asset.name)
  const sizeBytes = asset.size && asset.size > 0 ? asset.size : new File(asset.uri).size
  return {
    uri: asset.uri,
    fileName: asset.name,
    mimeType,
    sizeBytes,
  }
}
