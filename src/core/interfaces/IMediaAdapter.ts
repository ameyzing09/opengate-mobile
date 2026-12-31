export interface CapturedPhoto {
  uri: string
  width: number
  height: number
}

export interface IMediaAdapter {
  pickFromCamera(): Promise<CapturedPhoto | null>
  compressForUpload(photo: CapturedPhoto): Promise<CapturedPhoto>
}