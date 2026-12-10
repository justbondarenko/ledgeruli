import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it } from 'vitest'
import AttachmentPreviewSheet from '~/components/record/AttachmentPreviewSheet.vue'

enableAutoUnmount(afterEach)

const pdf = {
  id: '22222222-2222-4222-8222-222222222222',
  filename: 'statement.pdf',
  contentType: 'application/pdf',
  size: 2048,
}

describe('AttachmentPreviewSheet', () => {
  it('renders a PDF in a right-side sheet and keeps download available', async () => {
    await mountSuspended(AttachmentPreviewSheet, {
      props: { open: true, attachment: pdf },
    })
    await flushPromises()

    const sheet = document.querySelector<HTMLElement>('[data-testid="attachment-preview-sheet"]')
    const frame = sheet?.querySelector<HTMLIFrameElement>('[data-testid="attachment-pdf-preview"]')
    const download = sheet?.querySelector<HTMLAnchorElement>('a[download]')

    expect(sheet?.dataset.side).toBe('right')
    expect(sheet?.textContent).toContain('statement.pdf')
    expect(frame?.getAttribute('src')).toBe(`/api/attachments/${pdf.id}?preview=1`)
    expect(download?.getAttribute('href')).toBe(`/api/attachments/${pdf.id}`)
  })

  it('renders an image with its filename as alternative text', async () => {
    const image = { ...pdf, filename: 'receipt.png', contentType: 'image/png' }
    await mountSuspended(AttachmentPreviewSheet, {
      props: { open: true, attachment: image },
    })
    await flushPromises()

    const preview = document.querySelector<HTMLImageElement>(
      '[data-testid="attachment-image-preview"]',
    )
    expect(preview?.getAttribute('src')).toBe(`/api/attachments/${image.id}?preview=1`)
    expect(preview?.getAttribute('alt')).toBe('receipt.png')
  })
})
