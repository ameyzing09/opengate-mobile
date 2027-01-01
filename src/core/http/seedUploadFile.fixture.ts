import { File, Paths } from 'expo-file-system'

const JPEG_STUB = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])

export async function seedUploadFile(name: string): Promise<string> {
  if (!Paths.cache.exists) {
    Paths.cache.create()
  }
  const file = new File(Paths.cache, name)
  await file.write(JPEG_STUB)
  return file.uri
}
