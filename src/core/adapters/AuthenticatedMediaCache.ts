import { Directory, File, Paths } from 'expo-file-system'
import type { IAuthenticatedMediaCache } from '@/core/interfaces/IAuthenticatedMediaCache'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'

function cacheKeyFromUri(uri: string): string {
  let hash = 0
  for (let i = 0; i < uri.length; i += 1) {
    hash = (hash << 5) - hash + uri.charCodeAt(i)
    hash |= 0
  }
  return `media-${Math.abs(hash)}.bin`
}

export class AuthenticatedMediaCache implements IAuthenticatedMediaCache {
  private readonly folder: Directory

  constructor(private readonly sessionStore: IAuthSessionStore) {
    this.folder = new Directory(Paths.cache, 'opengate-auth-media')
    if (!this.folder.exists) {
      this.folder.create()
    }
  }

  async resolveAuthenticatedUri(remoteUri: string): Promise<string> {
    const localName = cacheKeyFromUri(remoteUri)
    const destination = new File(this.folder, localName)
    if (destination.exists) {
      return destination.uri
    }
    const token = this.sessionStore.getAccessToken()
    if (!token) {
      throw new Error('Not authenticated')
    }
    await File.downloadFileAsync(remoteUri, destination, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return destination.uri
  }

  async evict(remoteUri: string): Promise<void> {
    const localName = cacheKeyFromUri(remoteUri)
    const destination = new File(this.folder, localName)
    if (destination.exists) {
      destination.delete()
    }
  }

  async clearAll(): Promise<void> {
    if (this.folder.exists) {
      this.folder.delete()
      this.folder.create()
    }
  }
}