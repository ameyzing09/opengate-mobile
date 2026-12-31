import 'react-native-gesture-handler'
import { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import { bundledFonts } from '@/fonts'
import '@/i18n'
import { bootstrapLocale } from '@/i18n'
import { ThemeProvider } from '@/design-system/ThemeProvider'
import { AppLoadingScreen } from '@/design-system/primitives/AppLoadingScreen'
import { StatusBar } from 'expo-status-bar'
import { useTheme } from '@/design-system/ThemeProvider'
import { ServicesProvider } from '@/providers/ServicesProvider'

function RootStack() {
  const { mode } = useTheme()
  return (
    <>
      <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  )
}

export default function RootLayout() {
  const [localeReady, setLocaleReady] = useState(false)
  const [fontsLoaded] = useFonts(bundledFonts)

  useEffect(() => {
    void bootstrapLocale().finally(() => setLocaleReady(true))
  }, [])

  if (!fontsLoaded || !localeReady) {
    return (
      <ThemeProvider>
        <AppLoadingScreen />
      </ThemeProvider>
    )
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ServicesProvider>
            <RootStack />
          </ServicesProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}