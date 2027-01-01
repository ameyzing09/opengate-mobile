import { File } from 'expo-file-system'
import type { CompressedUploadPart } from '@/core/interfaces/IPhotoCompressionService'

export function appendUploadFile(form: FormData, part: CompressedUploadPart): void {
  form.append('file', new File(part.uri), part.name)
}
