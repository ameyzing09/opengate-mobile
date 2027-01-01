import { router } from 'expo-router'

export function safeBack(): void {
  if (router.canGoBack()) {
    router.back()
    return
  }
  router.replace('/')
}
