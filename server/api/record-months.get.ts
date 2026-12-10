// Outside /api/records so it cannot be mistaken for a record id, the same way
// the next invoice number sits outside /api/invoices.
import { listRecordMonths } from '../db'
import { requireDb } from '../utils/bindings'

export default defineEventHandler(async (event) => {
  return await listRecordMonths(requireDb(event))
})
