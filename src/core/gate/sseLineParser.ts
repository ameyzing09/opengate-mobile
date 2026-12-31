export type ParsedSseEvent = { event: string; data: string }

export function consumeSseChunk(
  buffer: string,
  chunk: string,
): { events: ParsedSseEvent[]; remainder: string } {
  const combined = buffer + chunk
  const parts = combined.split('\n\n')
  const remainder = parts.pop() ?? ''
  const events: ParsedSseEvent[] = []
  for (const block of parts) {
    const parsed = parseSseBlock(block)
    if (parsed) {
      events.push(parsed)
    }
  }
  return { events, remainder }
}

function parseSseBlock(block: string): ParsedSseEvent | null {
  const lines = block.split('\n')
  if (lines.every((line) => line.startsWith(':') || line.trim() === '')) {
    return null
  }
  let event = 'message'
  const dataLines: string[] = []
  for (const line of lines) {
    if (line.startsWith(':')) {
      continue
    }
    if (line.startsWith('event:')) {
      event = line.slice('event:'.length).trim()
      continue
    }
    if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trim())
    }
  }
  if (dataLines.length === 0) {
    return null
  }
  return { event, data: dataLines.join('\n') }
}