import { helpdeskPhotoUploadSchema } from '@/core/helpdesk/helpdeskSchemas'
import { joinUrl } from '@/core/http/urlUtils'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'
import type { HelpdeskPhotoKind } from '@/core/helpdesk/helpdeskSchemas'

export function helpdeskPhotoPath(ticketId: string, kind: HelpdeskPhotoKind): string {
  return `/api/v1/helpdesk/tickets/${encodeURIComponent(ticketId)}/photos/${kind}`
}

export async function uploadHelpdeskPhoto(
  http: IHttpClient,
  photoCompression: IPhotoCompressionService,
  photoUri: string,
): Promise<string> {
  const part = await photoCompression.compressImageForUpload(photoUri)
  const form = new FormData()
  form.append('file', {
    uri: part.uri,
    name: part.name,
    type: part.type,
  } as unknown as Blob)
  const raw = await http.request<unknown>('/api/v1/helpdesk/photos', {
    method: 'POST',
    bodyForm: form,
  })
  return helpdeskPhotoUploadSchema.parse(raw).photoToken
}

export async function helpdeskPhotoRemoteUrl(
  sessionStore: IAuthSessionStore,
  ticketId: string,
  kind: HelpdeskPhotoKind,
): Promise<string> {
  const config = await sessionStore.loadSocietyConfig()
  if (!config?.baseUrl) {
    throw new Error('Society is not bound')
  }
  return joinUrl(config.baseUrl, helpdeskPhotoPath(ticketId, kind))
}
