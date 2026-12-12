import { sendDeclarationReminder } from '../services/declaration-reminders'
import type { D1Database } from '../utils/bindings'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('cloudflare:scheduled', ({ controller, env }) =>
    sendDeclarationReminder(
      useRuntimeConfig().ledgeruliOrigin,
      (env as { DB?: D1Database }).DB,
      new Date(controller.scheduledTime),
    ),
  )
})
