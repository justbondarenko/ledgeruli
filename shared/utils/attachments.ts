export type AttachmentPreviewKind = 'image' | 'pdf'

const PREVIEWABLE_IMAGE_TYPES = new Set([
  'image/avif',
  'image/bmp',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

function normalizedContentType(contentType: string) {
  return contentType.split(';', 1)[0]?.trim().toLowerCase() ?? ''
}

export function attachmentPreviewKind(contentType: string): AttachmentPreviewKind | null {
  const normalized = normalizedContentType(contentType)
  if (normalized === 'application/pdf') return 'pdf'
  if (PREVIEWABLE_IMAGE_TYPES.has(normalized)) return 'image'
  return null
}

export function canPreviewAttachment(contentType: string) {
  return attachmentPreviewKind(contentType) !== null
}

export function attachmentDisposition(contentType: string, previewRequested: boolean) {
  return previewRequested && canPreviewAttachment(contentType) ? 'inline' : 'attachment'
}
