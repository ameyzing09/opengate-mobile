import { gateEntrySchema, type GateEntry } from '@/core/api/gateSchemas'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'
import { joinUrl, normalizeBaseUrl } from '@/core/http/urlUtils'
import { consumeSseChunk } from '@/core/gate/sseLineParser'

export type GateStreamHandlers = {
  onEntryCreated?: (entry: GateEntry) => void
  onEntryDecided?: (entry: GateEntry) => void
  onError?: (message: string) => void
}

type ActiveStream = {
  xhr: XMLHttpRequest
  abort: () => void
}

const MAX_BACKOFF_MS = 30_000

export class GateStreamService {
  private active: ActiveStream | null = null
  private reconnectAttempt = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private handlers: GateStreamHandlers = {}
  private shouldRun = false

  constructor(private readonly sessionStore: IAuthSessionStore) {}

  setHandlers(handlers: GateStreamHandlers): void {
    this.handlers = handlers
  }

  connect(): void {
    this.shouldRun = true
    void this.openStream()
  }

  disconnect(): void {
    this.shouldRun = false
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.active?.abort()
    this.active = null
    this.reconnectAttempt = 0
  }

  private async openStream(): Promise<void> {
    if (!this.shouldRun) {
      return
    }
    const token = this.sessionStore.getAccessToken()
    const config = await this.sessionStore.loadSocietyConfig()
    if (!token || !config?.baseUrl) {
      return
    }
    const url = joinUrl(normalizeBaseUrl(config.baseUrl), '/api/v1/gate/entries/stream')
    const xhr = new XMLHttpRequest()
    const abort = () => xhr.abort()
    this.active = { xhr, abort }
    let buffer = ''
    let received = 0
    xhr.open('GET', url)
    xhr.setRequestHeader('Accept', 'text/event-stream')
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.onprogress = () => {
      const chunk = xhr.responseText.slice(received)
      received = xhr.responseText.length
      if (chunk.length === 0) {
        return
      }
      const parsed = consumeSseChunk(buffer, chunk)
      buffer = parsed.remainder
      for (const evt of parsed.events) {
        this.dispatchEvent(evt.event, evt.data)
      }
    }
    xhr.onload = () => this.scheduleReconnect()
    xhr.onerror = () => {
      this.handlers.onError?.('Gate stream disconnected')
      this.scheduleReconnect()
    }
    xhr.send()
  }

  private dispatchEvent(name: string, data: string): void {
    let parsed: unknown
    try {
      parsed = JSON.parse(data)
    } catch {
      return
    }
    const entryResult = gateEntrySchema.safeParse(parsed)
    if (!entryResult.success) {
      return
    }
    if (name === 'entry.created') {
      this.handlers.onEntryCreated?.(entryResult.data)
    } else if (name === 'entry.decided') {
      this.handlers.onEntryDecided?.(entryResult.data)
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldRun) {
      return
    }
    this.active = null
    const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** this.reconnectAttempt)
    this.reconnectAttempt += 1
    this.reconnectTimer = setTimeout(() => {
      void this.openStream()
    }, delay)
  }
}