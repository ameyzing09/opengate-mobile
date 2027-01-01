import { forwardRef, useMemo } from 'react'
import Svg, { Rect, Text as SvgText } from 'react-native-svg'
import { buildQrMatrix } from '@/core/qrcode/qrMatrix'
import { QUIET_MODULES } from '@/design-system/primitives/OfflineQrCode'
import { lightTheme } from '@/design-system/tokens'

const EXPORT_SIZE = 320
const QR_SIZE = 168
const QR_TOP = 78

type Props = {
  societyName: string
  flatLabel: string
  guestName: string
  otpCode: string
  qrPayload: string
  validity: string
}

export const GuestPassExportSvg = forwardRef<Svg, Props>(function GuestPassExportSvg(
  { societyName, flatLabel, guestName, otpCode, qrPayload, validity },
  ref,
) {
  const matrix = useMemo(() => buildQrMatrix(qrPayload), [qrPayload])
  const modules = matrix?.length ?? 0
  const totalModules = modules + QUIET_MODULES * 2
  const moduleSize = modules > 0 ? QR_SIZE / totalModules : 0
  const quiet = QUIET_MODULES * moduleSize
  const qrLeft = (EXPORT_SIZE - QR_SIZE) / 2

  return (
    <Svg ref={ref} width={EXPORT_SIZE} height={EXPORT_SIZE} viewBox={`0 0 ${EXPORT_SIZE} ${EXPORT_SIZE}`}>
      <Rect x={0} y={0} width={EXPORT_SIZE} height={EXPORT_SIZE} fill={lightTheme.bgSurfaceSolid} />
      <SvgText
        x={EXPORT_SIZE / 2}
        y={24}
        fill={lightTheme.textPrimary}
        fontSize={14}
        fontWeight="600"
        textAnchor="middle"
      >
        {societyName}
      </SvgText>
      <SvgText x={EXPORT_SIZE / 2} y={44} fill={lightTheme.textMuted} fontSize={12} textAnchor="middle">
        {flatLabel}
      </SvgText>
      <SvgText
        x={EXPORT_SIZE / 2}
        y={66}
        fill={lightTheme.textPrimary}
        fontSize={16}
        fontWeight="700"
        textAnchor="middle"
      >
        {guestName}
      </SvgText>
      {matrix
        ? matrix.map((row, y) =>
            row.map((dark, x) =>
              dark ? (
                <Rect
                  key={`${x}-${y}`}
                  x={qrLeft + quiet + x * moduleSize}
                  y={QR_TOP + quiet + y * moduleSize}
                  width={moduleSize}
                  height={moduleSize}
                  fill={lightTheme.textPrimary}
                />
              ) : null,
            ),
          )
        : null}
      <SvgText
        x={EXPORT_SIZE / 2}
        y={268}
        fill={lightTheme.textPrimary}
        fontSize={28}
        fontWeight="700"
        textAnchor="middle"
      >
        {otpCode}
      </SvgText>
      <SvgText x={EXPORT_SIZE / 2} y={296} fill={lightTheme.textMuted} fontSize={10} textAnchor="middle">
        {validity}
      </SvgText>
    </Svg>
  )
})
