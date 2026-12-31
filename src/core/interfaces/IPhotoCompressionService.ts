export type CompressedUploadPart = {
  uri: string
  name: string
  type: string
}

export interface IPhotoCompressionService {
  compressImageForUpload(sourceUri: string): Promise<CompressedUploadPart>
}