import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { useTheme } from '@/design-system/ThemeProvider'

export function LoginGateGraphic() {
  const { tokens } = useTheme()
  return (
    <Svg width="100%" height={132} viewBox="0 0 320 132" accessibilityRole="image">
      <Rect x={0} y={24} width={320} height={96} rx={24} fill={tokens.artWall} />
      <Rect x={18} y={40} width={284} height={64} rx={18} fill={tokens.artWallShade} opacity={0.55} />
      <Path
        d="M48 88V52c0-8 6-14 14-14h44c8 0 14 6 14 14v36"
        stroke={tokens.artLeaf}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={82} cy={70} r={6} fill={tokens.accent} />
      <Path
        d="M188 88V44c0-10 8-18 18-18h38c10 0 18 8 18 18v44"
        stroke={tokens.accent}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
      />
      <Rect x={214} y={72} width={22} height={16} rx={4} fill={tokens.accentWarm} opacity={0.85} />
    </Svg>
  )
}