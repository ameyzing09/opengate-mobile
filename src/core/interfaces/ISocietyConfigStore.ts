import type { SocietyConfig } from '@/core/domain/society'

export interface ISocietyConfigStore {
  loadSocietyConfig(): Promise<SocietyConfig | null>
  saveSocietyConfig(config: SocietyConfig): Promise<void>
  clearSociety(): Promise<void>
}