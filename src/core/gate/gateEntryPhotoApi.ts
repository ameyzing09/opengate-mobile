import { photoUploadResponseSchema } from '@/core/api/gateSchemas'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'
import { appendUploadFile } from '@/core/http/appendUploadFile'
import { joinUrl } from '@/core/http/urlUtils'

export async function uploadGateEntryPhoto(
  http: IHttpClient,
  photoCompression: IPhotoCompressionService,
  photoUri: string,
): Promise<string> {
  const part = await photoCompression.compressImageForUpload(photoUri)
  const form = new FormData()
  appendUploadFile(form, part)
  const raw = await http.request<unknown>('/api/v1/gate/photos', {
    method: 'POST',
    bodyForm: form,
  })
  return photoUploadResponseSchema.parse(raw).photoObjectKey
}

export async function gateEntryPhotoRemoteUrl(
  sessionStore: IAuthSessionStore,
  entryId: string,
): Promise<string> {
  const config = await sessionStore.loadSocietyConfig()
  if (!config?.baseUrl) {
    throw new Error('Society is not bound')
  }
  return joinUrl(config.baseUrl, `/api/v1/gate/entries/${entryId}/photo`)
}