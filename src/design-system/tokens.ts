export type ThemeMode = 'light' | 'dark'

export type IconBadgeTone = 'teal' | 'peach' | 'sky' | 'amber' | 'rose' | 'neutral'

export type ThemeTokens = {
  bgCanvas: string
  canvasMint: string
  canvasPeach: string
  bgSurface: string
  bgSurfaceSolid: string
  bgElevated: string
  bgSheet: string
  bgGlass: string
  bgControl: string
  bgPill: string
  bgInput: string
  bgShimmer: string
  textPrimary: string
  textMuted: string
  textOnAccent: string
  accent: string
  accentWarm: string
  chartSky: string
  success: string
  warning: string
  danger: string
  borderSubtle: string
  edgeHighlight: string
  artWall: string
  artWallShade: string
  artLeaf: string
  iconBadge: Record<
    Exclude<IconBadgeTone, 'neutral'>,
    { bg: string; fg: string }
  >
  touchTarget: number
  shellMax: number
  dockClearance: number
  radiusCard: number
  radiusSheet: number
  radiusControl: number
  spaceControlGap: number
  spaceSectionGap: number
  spaceChipGap: number
}

export const layoutTokens = {
  touchTarget: 44,
  shellMax: 448,
  dockClearance: 128,
  radiusCard: 22,
  radiusSheet: 28,
  radiusControl: 9999,
  spaceControlGap: 12,
  spaceSectionGap: 16,
  spaceChipGap: 8,
} as const

const lightIconBadge = {
  teal: { bg: '#dcefe9', fg: '#1b665e' },
  peach: { bg: '#fde6dc', fg: '#a84a2e' },
  sky: { bg: '#dfeef7', fg: '#23648c' },
  amber: { bg: '#fbefd6', fg: '#8a5600' },
  rose: { bg: '#fae3e6', fg: '#a3344a' },
} as const

const darkIconBadge = {
  teal: { bg: '#1f3532', fg: '#7fd6ca' },
  peach: { bg: '#3b2a25', fg: '#f4ae98' },
  sky: { bg: '#22303a', fg: '#8cc6e8' },
  amber: { bg: '#382f20', fg: '#f0c27a' },
  rose: { bg: '#3a2529', fg: '#f2a0ad' },
} as const

export const lightTheme: ThemeTokens = {
  bgCanvas: '#f5f7f2',
  canvasMint: '#e0f1eb',
  canvasPeach: '#fce8db',
  bgSurface: 'rgba(255, 255, 255, 0.84)',
  bgSurfaceSolid: '#ffffff',
  bgElevated: '#edf3ef',
  bgSheet: '#fafbf8',
  bgGlass: 'rgba(255, 255, 255, 0.7)',
  bgControl: 'rgba(255, 255, 255, 0.92)',
  bgPill: '#ffffff',
  bgInput: '#ffffff',
  bgShimmer: 'rgba(255, 255, 255, 0.75)',
  textPrimary: '#26302f',
  textMuted: '#5c5852',
  textOnAccent: '#ffffff',
  accent: '#1f7068',
  accentWarm: '#e8876b',
  chartSky: '#4f9cc8',
  success: '#226f3f',
  warning: '#8f5200',
  danger: '#b02a22',
  borderSubtle: 'rgba(38, 48, 47, 0.1)',
  edgeHighlight: 'rgba(255, 255, 255, 0.65)',
  artWall: '#fbf5ea',
  artWallShade: '#ecdfcb',
  artLeaf: '#9cc9b4',
  iconBadge: lightIconBadge,
  ...layoutTokens,
}

export const darkTheme: ThemeTokens = {
  bgCanvas: '#121213',
  canvasMint: '#151918',
  canvasPeach: '#181615',
  bgSurface: 'rgba(36, 36, 39, 0.86)',
  bgSurfaceSolid: '#222225',
  bgElevated: '#2e2e32',
  bgSheet: '#1b1b1e',
  bgGlass: 'rgba(28, 28, 31, 0.72)',
  bgControl: 'rgba(48, 48, 52, 0.9)',
  bgPill: '#3a3a3f',
  bgInput: '#2c2c30',
  bgShimmer: 'rgba(255, 255, 255, 0.08)',
  textPrimary: '#f2f1ee',
  textMuted: '#b3b1ac',
  textOnAccent: '#0c1a18',
  accent: '#5cc6b8',
  accentWarm: '#f0a088',
  chartSky: '#7dbde3',
  success: '#6fcf97',
  warning: '#f0b45a',
  danger: '#f4958c',
  borderSubtle: 'rgba(255, 255, 255, 0.1)',
  edgeHighlight: 'rgba(255, 255, 255, 0.07)',
  artWall: '#4a4640',
  artWallShade: '#383530',
  artLeaf: '#3f7a6c',
  iconBadge: darkIconBadge,
  ...layoutTokens,
}

export const fontFamilies = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const

export const tabularNums = { fontVariant: ['tabular-nums'] as ('tabular-nums')[] }