import { recordUpdateSchema } from '#shared/schemas/record'
import { multiplyDecimals } from '#shared/utils/decimal'
import { getRecord, updateRecord } from '../../db'
import { fetchNbgRate, NbgRateError } from '../../services/nbg'
import { apiError, nbgApiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedRecordId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedRecordId(event)
  const parsed = recordUpdateSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The record update is invalid.', parsed.error)

  const db = requireDb(event)
  const existing = await getRecord(db, id)
  if (!existing) throw apiError(404, 'RECORD_NOT_FOUND', 'Record not found.')

  const next = {
    date: parsed.data.date ?? existing.date,
    amount: parsed.data.amount ?? existing.amount,
    currency: parsed.data.currency ?? existing.currency,
    notes: parsed.data.notes === undefined ? existing.notes : parsed.data.notes,
  }

  let rate = existing.rate
  let rateValidFrom = existing.rateValidFrom
  if (parsed.data.date || parsed.data.amount || parsed.data.currency) {
    try {
      const published = await fetchNbgRate(next.date, next.currency)
      rate = published.rate
      rateValidFrom = published.validFromDate
    } catch (error) {
      if (error instanceof NbgRateError) throw nbgApiError(error)
      throw error
    }
  }

  const updated = await updateRecord(db, id, {
    ...next,
    rate,
    rateValidFrom,
    gelAmount: multiplyDecimals(next.amount, rate),
    updatedAt: new Date().toISOString(),
  })

  if (!updated) throw apiError(404, 'RECORD_NOT_FOUND', 'Record not found.')
  return updated
})
