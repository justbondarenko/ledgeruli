import { rateQuerySchema } from '#shared/schemas/record'
import { fetchNbgRate, NbgRateError } from '../services/nbg'
import { apiError, nbgApiError } from '../utils/api'

export default defineEventHandler(async (event) => {
  const parsed = rateQuerySchema.safeParse(getQuery(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The rate query is invalid.', parsed.error)

  try {
    return await fetchNbgRate(parsed.data.date, parsed.data.currency)
  } catch (error) {
    if (error instanceof NbgRateError) throw nbgApiError(error)
    throw error
  }
})
