import { describe, expect, it, vi } from 'vitest'
import { buildNbgRateUrl, fetchNbgRate, NbgRateError } from '../../server/services/nbg'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status })
}

const publishedRate = {
  code: 'USD',
  quantity: 1,
  rateFormated: '2.6076',
  rate: 2.6076,
  validFromDate: '2026-09-18T00:00:00.000Z',
}

describe('NBG rate client', () => {
  it('constructs the official endpoint URL', () => {
    const url = new URL(buildNbgRateUrl('2026-09-18', 'USD'))
    expect(url.origin + url.pathname).toBe(
      'https://nbg.gov.ge/gw/api/ct/monetarypolicy/currencies/en/json/',
    )
    expect(url.searchParams.get('currencies')).toBe('USD')
    expect(url.searchParams.get('date')).toBe('2026-09-18')
  })

  it('returns the published rate and validity date', async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse([{ currencies: [publishedRate] }]))

    await expect(fetchNbgRate('2026-09-18', 'USD', fetcher)).resolves.toEqual({
      currency: 'USD',
      date: '2026-09-18',
      rate: '2.6076',
      validFromDate: '2026-09-18T00:00:00.000Z',
    })
  })

  it('normalises rates quoted for multiple currency units', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse([
        {
          currencies: [{ ...publishedRate, quantity: 10, rate: 17.2414, rateFormated: '17.2414' }],
        },
      ]),
    )

    await expect(fetchNbgRate('2026-09-18', 'USD', fetcher)).resolves.toMatchObject({
      rate: '1.72414',
    })
  })

  it.each([
    ['network failure', vi.fn().mockRejectedValue(new Error('offline')), 'NBG_NETWORK_ERROR'],
    [
      'missing rate',
      vi.fn().mockResolvedValue(jsonResponse([{ currencies: [] }])),
      'NBG_RATE_NOT_FOUND',
    ],
    [
      'malformed response',
      vi.fn().mockResolvedValue(jsonResponse([{ currencies: [{ code: 'USD' }] }])),
      'NBG_MALFORMED_RESPONSE',
    ],
  ])('reports %s', async (_name, fetcher, code) => {
    try {
      await fetchNbgRate('2026-09-18', 'USD', fetcher)
      throw new Error('Expected rate lookup to fail')
    } catch (error) {
      expect(error).toBeInstanceOf(NbgRateError)
      expect((error as NbgRateError).code).toBe(code)
    }
  })
})
