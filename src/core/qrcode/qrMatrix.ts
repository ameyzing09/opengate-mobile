import QRCode from 'qrcode'

export function buildQrMatrix(payload: string): boolean[][] | null {
  const trimmed = payload.trim()
  if (!trimmed) {
    return null
  }
  try {
    const qr = QRCode.create(trimmed, { errorCorrectionLevel: 'M' })
    const size = qr.modules.size
    const rows: boolean[][] = []
    for (let y = 0; y < size; y += 1) {
      const line: boolean[] = []
      for (let x = 0; x < size; x += 1) {
        line.push(qr.modules.get(x, y) === 1)
      }
      rows.push(line)
    }
    return rows
  } catch {
    return null
  }
}