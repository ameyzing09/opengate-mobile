import * as SecureStore from 'expo-secure-store'

const LOCALE_KEY = 'opengate.locale'

export async function loadPersistedLocale(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(LOCALE_KEY)
  } catch {
    return null
  }
}

export async function persistLocale(code: string): Promise<void> {
  await SecureStore.setItemAsync(LOCALE_KEY, code)
}