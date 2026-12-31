import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { createAppServices, type AppServices } from '@/providers/createAppServices'

const ServicesContext = createContext<AppServices | null>(null)

type Props = {
  children: ReactNode
}

export function ServicesProvider({ children }: Props) {
  const services = useMemo(() => createAppServices(), [])
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>
}

export function useServices(): AppServices {
  const ctx = useContext(ServicesContext)
  if (!ctx) {
    throw new Error('ServicesProvider is missing')
  }
  return ctx
}