import { requireDebugAccess } from '../../utils/debug-access'

export default defineEventHandler(async (event) => ({ email: await requireDebugAccess(event) }))
