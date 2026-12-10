import { describe, expect, it } from 'vitest'
import {
  attachmentDisposition,
  attachmentPreviewKind,
  canPreviewAttachment,
} from '#shared/utils/attachments'

describe('attachment previews', () => {
  it('recognizes PDFs and images with normalized content types', () => {
    expect(attachmentPreviewKind('application/pdf')).toBe('pdf')
    expect(attachmentPreviewKind('IMAGE/PNG; charset=binary')).toBe('image')
    expect(canPreviewAttachment('image/webp')).toBe(true)
  })

  it('leaves other attachment types download-only', () => {
    expect(attachmentPreviewKind('text/plain')).toBeNull()
    expect(canPreviewAttachment('application/zip')).toBe(false)
    expect(canPreviewAttachment('image/svg+xml')).toBe(false)
  })

  it('uses inline disposition only for previewable content', () => {
    expect(attachmentDisposition('application/pdf', true)).toBe('inline')
    expect(attachmentDisposition('image/jpeg', true)).toBe('inline')
    expect(attachmentDisposition('text/html', true)).toBe('attachment')
    expect(attachmentDisposition('application/pdf', false)).toBe('attachment')
  })
})
