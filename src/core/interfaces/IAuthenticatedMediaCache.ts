export interface IAuthenticatedMediaCache {
  resolveAuthenticatedUri(remoteUri: string): Promise<string>
  evict(remoteUri: string): Promise<void>
  clearAll(): Promise<void>
}