import { listFilings } from '../../db'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  return await listFilings(requireDb(event))
})
