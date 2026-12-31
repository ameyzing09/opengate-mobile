import * as ImageManipulator from 'expo-image-manipulator'
import type {
  CompressedUploadPart,
  IPhotoCompressionService,
} from '@/core/interfaces/IPhotoCompressionService'

const MAX_EDGE = 800
const JPEG_QUALITY = 0.72

export class NativePhotoCompressionService implements IPhotoCompressionService {
  async compressImageForUpload(sourceUri: string): Promise<CompressedUploadPart> {
    const resized = await ImageManipulator.manipulateAsync(
      sourceUri,
      [{ resize: { width: MAX_EDGE, height: MAX_EDGE } }],
      { compress: JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
    )
    const name = `upload-${Date.now()}.jpg`
    return {
      uri: resized.uri,
      name,
      type: 'image/jpeg',
    }
  }
}