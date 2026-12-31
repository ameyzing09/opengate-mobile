import { useEffect, useState } from 'react'
import { Redirect, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useServices } from '@/providers/ServicesProvider'
import { isOfficeRole } from '@/core/domain/roles'
import { AppLoadingScreen } from '@/design-system/primitives/AppLoadingScreen'
import { OfficeRoleRedirectScreen } from '@/features/auth/OfficeRoleRedirectScreen'

type BootPhase = 'loading' | 'office' | 'ready'

export default function Index() {
  const { t } = useTranslation()
  const { auth, sessionStore } = useServices()
  const [phase, setPhase] = useState<BootPhase>('loading')
  const [target, setTarget] = useState<Href | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      const society = await sessionStore.loadSocietyConfig()
      if (!society) {
        if (!cancelled) {
          setTarget('/bind-society')
          setPhase('ready')
        }
        return
      }
      const user = await auth.restoreSession()
      if (!user) {
        if (!cancelled) {
          setTarget('/login')
          setPhase('ready')
        }
        return
      }
      if (isOfficeRole(user.role)) {
        if (!cancelled) {
          setPhase('office')
        }
        return
      }
      if (!cancelled) {
        setTarget(user.role === 'GUARD' ? '/(guard)' : '/(resident)')
        setPhase('ready')
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [auth, sessionStore])

  if (phase === 'loading') {
    return <AppLoadingScreen label={t('mobile.boot.checking')} />
  }
  if (phase === 'office') {
    return (
      <OfficeRoleRedirectScreen
        signingOut={signingOut}
        onSignOut={() => {
          setSigningOut(true)
          void auth.logout().finally(() => {
            setSigningOut(false)
            setTarget('/login')
            setPhase('ready')
          })
        }}
      />
    )
  }
  if (target) {
    return <Redirect href={target} />
  }
  return <AppLoadingScreen label={t('mobile.boot.checking')} />
}