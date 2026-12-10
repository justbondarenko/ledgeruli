import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import { Alert } from '~/components/ui/alert'
import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Skeleton } from '~/components/ui/skeleton'
import { Textarea } from '~/components/ui/textarea'

describe('ui primitives render with token classes', () => {
  it('button defaults to the ink fill', async () => {
    const c = await mountSuspended(Button, { slots: { default: () => 'Save' } })
    const cls = c.get('button').classes()
    expect(c.text()).toBe('Save')
    expect(cls).toContain('bg-primary')
    expect(cls).toContain('text-primary-foreground')
  })

  it('button destructive variant uses the destructive token', async () => {
    const c = await mountSuspended(Button, {
      props: { variant: 'destructive' },
      slots: { default: () => 'Delete' },
    })
    expect(c.get('button').classes().join(' ')).toContain('destructive')
  })

  it('alert warning variant uses the warning token', async () => {
    const c = await mountSuspended(Alert, {
      props: { variant: 'warning' },
      slots: { default: () => 'File the declaration soon.' },
    })
    const cls = c.get('[data-slot="alert"]').classes()
    expect(cls).toContain('border-warning/50')
    expect(cls).toContain('bg-warning/10')
  })

  it('input sits on the hairline border token', async () => {
    const c = await mountSuspended(Input)
    const cls = c.get('input').classes()
    expect(cls).toContain('border-input')
  })

  it('input reflects aria-invalid for validation states', async () => {
    const c = await mountSuspended(Input, { attrs: { 'aria-invalid': 'true' } })
    expect(c.get('input').attributes('aria-invalid')).toBe('true')
  })

  it('card exposes its content through the styled slot', async () => {
    const c = await mountSuspended(Card, { slots: { default: () => 'body' } })
    expect(c.get('[data-slot="card"]').text()).toBe('body')
  })

  it('card content renders its slot', async () => {
    const c = await mountSuspended(CardContent, { slots: { default: () => 'Total in GEL' } })
    expect(c.text()).toBe('Total in GEL')
  })

  it('label renders and carries a for attribute', async () => {
    const c = await mountSuspended(Label, {
      attrs: { for: 'amount' },
      slots: { default: () => 'Amount' },
    })
    expect(c.text()).toBe('Amount')
    expect(c.get('label').attributes('for')).toBe('amount')
  })

  it('textarea applies the border token', async () => {
    const c = await mountSuspended(Textarea)
    expect(c.get('textarea').classes()).toContain('border-input')
  })

  it('skeleton uses the muted surface token', async () => {
    const c = await mountSuspended(Skeleton)
    expect(c.get('[data-slot="skeleton"]').classes()).toContain('bg-muted')
  })
})
