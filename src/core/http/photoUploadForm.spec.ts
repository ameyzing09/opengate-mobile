import { uploadHelpdeskPhoto } from '@/core/helpdesk/helpdeskPhotoApi'
import { uploadGateEntryPhoto } from '@/core/gate/gateEntryPhotoApi'
import { seedUploadFile } from '@/core/http/seedUploadFile.fixture'
import type { IHttpClient } from '@/core/interfaces/IHttpClient'
import type { IPhotoCompressionService } from '@/core/interfaces/IPhotoCompressionService'

let compressedUri = 'file:///compressed.jpg'

const compression: IPhotoCompressionService = {
  compressImageForUpload: jest.fn().mockImplementation(async () => ({
    uri: compressedUri,
    name: 'upload.jpg',
    type: 'image/jpeg',
  })),
}

function filePart(form: FormData): unknown {
  const entries = [...form.entries()]
  const match = entries.find(([name]) => name === 'file')
  return match?.[1]
}

function isExpoFetchFilePart(part: unknown): boolean {
  if (typeof part !== 'object' || part === null) {
    return false
  }
  if (part instanceof Blob) {
    return true
  }
  return 'bytes' in part && typeof (part as { bytes?: unknown }).bytes === 'function'
}

async function expectSerializableJpeg(part: unknown): Promise<void> {
  expect(isExpoFetchFilePart(part)).toBe(true)
  if (part instanceof Blob) {
    expect(part.size).toBeGreaterThan(0)
    expect(part.type === '' || part.type.includes('jpeg') || part.type.includes('octet-stream')).toBe(
      true,
    )
  }
}

describe('photo upload FormData', () => {
  beforeEach(async () => {
    compressedUri = await seedUploadFile('compressed.jpg')
  })

  it('appends a helpdesk photo part that expo/fetch can serialize', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({ photoToken: 'helpdesk-photos/abc.jpg' }),
    }
    await uploadHelpdeskPhoto(http, compression, 'file:///raw.jpg')
    const options = (http.request as jest.Mock).mock.calls[0]?.[1] as { bodyForm?: FormData }
    const part = filePart(options.bodyForm as FormData)
    await expectSerializableJpeg(part)
    expect(part).not.toEqual(
      expect.objectContaining({ uri: compressedUri, name: 'upload.jpg' }),
    )
  })

  it('appends a gate photo part that expo/fetch can serialize', async () => {
    const http: IHttpClient = {
      request: jest.fn().mockResolvedValue({ photoObjectKey: 'gate-photos/abc.jpg' }),
    }
    await uploadGateEntryPhoto(http, compression, 'file:///raw.jpg')
    const options = (http.request as jest.Mock).mock.calls[0]?.[1] as { bodyForm?: FormData }
    const part = filePart(options.bodyForm as FormData)
    await expectSerializableJpeg(part)
    expect(part).not.toEqual(
      expect.objectContaining({ uri: compressedUri, name: 'upload.jpg' }),
    )
  })
})
