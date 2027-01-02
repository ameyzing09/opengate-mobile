import { File } from 'expo-file-system'
import { ApiRequestError } from '@/core/http/apiErrorMessage'
import {
  KYC_MAX_BYTES,
  kycMimeSchema,
  type UploadKycDocumentInput,
} from '@/core/kyc/kycSchemas'

export function assertKycUploadAllowed(input: UploadKycDocumentInput): void {
  const mime = kycMimeSchema.safeParse(input.mimeType)
  if (!mime.success) {
    throw new ApiRequestError('Only PDF, JPEG, PNG and WebP files are allowed', 400, 'UNSUPPORTED_MEDIA')
  }
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    throw new ApiRequestError('A file part is required', 400, 'FILE_REQUIRED')
  }
  if (input.sizeBytes > KYC_MAX_BYTES) {
    throw new ApiRequestError('KYC file must be 5MB or smaller', 413, 'FILE_TOO_LARGE')
  }
}

export function appendKycUpload(form: FormData, input: UploadKycDocumentInput): void {
  form.append('file', new File(input.uri), input.fileName)
  form.append('docType', input.docType)
  const leaseId = input.tenantLeaseId?.trim()
  if (leaseId) {
    form.append('tenantLeaseId', leaseId)
  }
}
