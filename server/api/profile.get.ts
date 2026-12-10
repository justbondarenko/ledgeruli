import { getProfile } from '../db'
import { requireDb } from '../utils/bindings'

// Before the business data is filled in there is no profile resource, so this
// answers 204 rather than 404 — "nothing here yet" is a success, not an error.
export default defineEventHandler(async (event) => {
  return await getProfile(requireDb(event))
})
