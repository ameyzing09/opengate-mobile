import { consumeSseChunk } from '@/core/gate/sseLineParser'
import { GateStreamService } from '@/core/gate/GateStreamService'
import type { IAuthSessionStore } from '@/core/interfaces/IAuthSessionStore'

describe('sseLineParser', () => {
  it('parses frames split across chunks and ignores heartbeat comments', () => {
    const first = consumeSseChunk('', 'event: entry.created\ndata: {"id":"1"')
    expect(first.events).toHaveLength(0)
    const second = consumeSseChunk(first.remainder, '}\n\n: heartbeat\n\n')
    expect(second.events).toHaveLength(1)
    expect(second.events[0]?.event).toBe('entry.created')
  })

  it('recovers from malformed JSON by skipping dispatch', () => {
    const parsed = consumeSseChunk('', 'event: entry.created\ndata: {not-json}\n\n')
    expect(parsed.events).toHaveLength(1)
    expect(() => JSON.parse(parsed.events[0]?.data ?? '')).toThrow()
  })
})

describe('GateStreamService', () => {
  it('disconnect clears reconnect timers without throwing', () => {
    const service = new GateStreamService({
      getAccessToken: () => null,
      setAccessToken: jest.fn(),
      getUser: () => null,
      setUser: jest.fn(),
      loadRefreshToken: jest.fn(),
      saveRefreshToken: jest.fn(),
      loadSocietyConfig: jest.fn(),
      saveSocietyConfig: jest.fn(),
      clearSession: jest.fn(),
      clearSociety: jest.fn(),
    })
    service.connect()
    expect(() => service.disconnect()).not.toThrow()
  })
})