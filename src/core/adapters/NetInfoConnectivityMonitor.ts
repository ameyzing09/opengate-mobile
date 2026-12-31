import NetInfo from '@react-native-community/netinfo'
import type { INetworkMonitor } from '@/core/interfaces/INetworkMonitor'

export class NetInfoConnectivityMonitor implements INetworkMonitor {
  async isOnline(): Promise<boolean> {
    const state = await NetInfo.fetch()
    return state.isConnected === true && state.isInternetReachable !== false
  }

  subscribe(listener: (online: boolean) => void): () => void {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected === true && state.isInternetReachable !== false
      listener(online)
    })
    return unsubscribe
  }
}