export interface INetworkMonitor {
  isOnline(): Promise<boolean>
  subscribe(listener: (online: boolean) => void): () => void
}