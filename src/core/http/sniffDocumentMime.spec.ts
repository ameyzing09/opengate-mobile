import { sniffDocumentMime } from '@/core/http/sniffDocumentMime'

describe('sniffDocumentMime', () => {
  it('detects JPEG, PNG, WebP, and PDF magic bytes', () => {
    expect(sniffDocumentMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]), 'application/octet-stream')).toBe(
      'image/jpeg',
    )
    expect(
      sniffDocumentMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'x'),
    ).toBe('image/png')
    expect(
      sniffDocumentMime(
        Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]),
        'x',
      ),
    ).toBe('image/webp')
    expect(sniffDocumentMime(Uint8Array.from([0x25, 0x50, 0x44, 0x46]), 'x')).toBe('application/pdf')
  })

  it('falls back when bytes are empty or unknown', () => {
    expect(sniffDocumentMime(new Uint8Array(), 'application/pdf')).toBe('application/pdf')
    expect(sniffDocumentMime(Uint8Array.from([0x00, 0x01]), 'image/jpeg')).toBe('image/jpeg')
  })
})
