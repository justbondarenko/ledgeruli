import { analyticsQuerySchema } from '#shared/schemas/analytics'
import { tbilisiToday } from '#shared/utils/declaration'
import { getAnalyticsOverview } from '../db'
import { apiError } from '../utils/api'
import { requireDb } from '../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = analyticsQuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    throw apiError(400, 'VALIDATION_ERROR', 'Invalid analytics query parameters.', parsed.error)
  }

  const db = requireDb(event)
  return await getAnalyticsOverview(db, {
    today: tbilisiToday(),
    year: parsed.data.year,
  })
})
