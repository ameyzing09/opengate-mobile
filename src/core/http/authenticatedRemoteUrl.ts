import { joinUrl } from '@/core/http/urlUtils'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'

export async function authenticatedRemoteUrl(
  sessionStore: IAuthSessionStore,
  path: string,
): Promise<string> {
  const config = await sessionStore.loadSocietyConfig()
  if (!config?.baseUrl) {
    throw new Error('Society is not bound')
  }
  return joinUrl(config.baseUrl, path)
}
