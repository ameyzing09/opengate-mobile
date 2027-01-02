;(globalThis as { __DEV__?: boolean }).__DEV__ = true

import '@testing-library/jest-native/extend-expect'

const originalFormDataAppend = FormData.prototype.append
FormData.prototype.append = function appendUploadPart(
  this: FormData,
  name: string,
  value: string | Blob,
  fileName?: string,
) {
  const maybeFile = value as unknown as { bytesSync?: () => Uint8Array; type?: string; name?: string }
  if (
    value !== null &&
    typeof value === 'object' &&
    !(value instanceof Blob) &&
    typeof maybeFile.bytesSync === 'function'
  ) {
    const blob = new Blob([maybeFile.bytesSync()], {
      type: maybeFile.type || 'application/octet-stream',
    })
    originalFormDataAppend.call(this, name, blob, fileName ?? maybeFile.name)
    return
  }
  if (typeof value === 'string') {
    originalFormDataAppend.call(this, name, new Blob([value], { type: 'text/plain' }), fileName)
    return
  }
  originalFormDataAppend.call(this, name, value, fileName)
}

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}))