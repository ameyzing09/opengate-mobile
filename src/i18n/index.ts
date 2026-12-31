import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '@/i18n/locales/en.json'
import hi from '@/i18n/locales/hi.json'
import mr from '@/i18n/locales/mr.json'
import { loadPersistedLocale, persistLocale } from '@/i18n/localeStorage'

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    mr: { translation: mr },
    hi: { translation: hi },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export async function bootstrapLocale(): Promise<void> {
  const saved = await loadPersistedLocale()
  if (saved && ['en', 'mr', 'hi'].includes(saved)) {
    await i18n.changeLanguage(saved)
  }
}

export async function changeAppLocale(code: string): Promise<void> {
  await i18n.changeLanguage(code)
  await persistLocale(code)
}

export default i18n