import { z } from 'zod/v4'
import type { Currency, RateResult } from '#shared/schemas/record'
import { positiveDecimalSchema, rateSchema } from '#shared/schemas/record'
import { divideDecimalByInteger } from '#shared/utils/decimal'

const NBG_ENDPOINT = 'https://nbg.gov.ge/gw/api/ct/monetarypolicy/currencies/en/json/'

const nbgResponseSchema = z.array(
  z.object({
    currencies: z.array(
      z.object({
        code: z.string(),
        quantity: z.number().int().positive(),
        rate: z.union([z.number().positive(), positiveDecimalSchema]),
        rateFormated: z.string().optional(),
        validFromDate: z.string().datetime(),
      }),
    ),
  }),
)

export type NbgErrorCode = 'NBG_NETWORK_ERROR' | 'NBG_RATE_NOT_FOUND' | 'NBG_MALFORMED_RESPONSE'

export class NbgRateError extends Error {
  constructor(
    public readonly code: NbgErrorCode,
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message)
    this.name = 'NbgRateError'
  }
}

export function buildNbgRateUrl(date: string, currency: Currency) {
  const url = new URL(NBG_ENDPOINT)
  url.searchParams.set('currencies', currency)
  url.searchParams.set('date', date)
  return url.toString()
}

export async function fetchNbgRate(
  date: string,
  currency: Currency,
  fetcher: typeof fetch = fetch,
): Promise<RateResult> {
  let response: Response

  try {
    response = await fetcher(buildNbgRateUrl(date, currency), {
      headers: { accept: 'application/json' },
    })
  } catch (error) {
    throw new NbgRateError('NBG_NETWORK_ERROR', 'The NBG rate service could not be reached.', error)
  }

  if (!response.ok) {
    throw new NbgRateError(
      'NBG_NETWORK_ERROR',
      `The NBG rate service returned HTTP ${response.status}.`,
    )
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    throw new NbgRateError('NBG_MALFORMED_RESPONSE', 'The NBG response was not valid JSON.', error)
  }

  const parsed = nbgResponseSchema.safeParse(payload)
  if (!parsed.success) {
    throw new NbgRateError(
      'NBG_MALFORMED_RESPONSE',
      'The NBG response did not match the expected rate format.',
      parsed.error,
    )
  }

  const published = parsed.data
    .flatMap((entry) => entry.currencies)
    .find((rate) => rate.code === currency)
  if (!published) {
    throw new NbgRateError(
      'NBG_RATE_NOT_FOUND',
      `NBG did not publish a ${currency} rate for ${date}.`,
    )
  }

  const rawRate = (published.rateFormated ?? String(published.rate)).replace(',', '.')
  const rate = divideDecimalByInteger(positiveDecimalSchema.parse(rawRate), published.quantity)

  return rateSchema.parse({
    currency,
    date,
    rate,
    validFromDate: published.validFromDate,
  })
}
