import { requireDebugAccess } from '../utils/debug-access'

export default defineEventHandler(async (event) => {
  if (/^\/debug\/?$/i.test(getRequestURL(event).pathname)) await requireDebugAccess(event)
})
