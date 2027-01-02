import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

export async function shareAuthenticatedFile(input: {
  localUri: string
  fileName: string
  mimeType: string
  dialogTitle: string
}): Promise<void> {
  const available = await Sharing.isAvailableAsync()
  if (!available) {
    throw new Error('Sharing is unavailable')
  }
  const safeName = input.fileName.replace(/[/\\]/g, '_') || 'document.bin'
  const dest = new File(Paths.cache, safeName)
  if (dest.exists) dest.delete()
  const source = new File(input.localUri)
  dest.create({ overwrite: true })
  await dest.write(await source.bytes())
  await Sharing.shareAsync(dest.uri, {
    mimeType: input.mimeType,
    dialogTitle: input.dialogTitle,
  })
  if (dest.exists) dest.delete()
}
