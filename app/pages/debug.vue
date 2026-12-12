<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'

definePageMeta({
  middleware: async () => {
    const email = useState<string | null>('debug-access-email', () => null)
    email.value = null
    const identity = await $fetch('/api/debug/access').catch(() => null)
    if (!identity || (!import.meta.dev && !identity.email)) {
      throw createError({ statusCode: 403, statusMessage: 'Debug access denied', fatal: true })
    }
    email.value = identity.email
  },
})

useHead({ title: 'Debug' })

const email = useState<string | null>('debug-access-email', () => null)
const reminders = [
  { day: 5, label: '5th · Filing window open' },
  { day: 10, label: '10th · Declaration reminder' },
  { day: 14, label: '14th · Due tomorrow' },
] as const

const useLedgerData = ref(false)
const sending = ref<number | null>(null)
const sent = reactive({ 5: 0, 10: 0, 14: 0 })
const feedback = ref('')
const failed = ref(false)

async function sendReminder(reminder: (typeof reminders)[number]) {
  sending.value = reminder.day
  feedback.value = ''
  failed.value = false
  try {
    await $fetch('/api/debug/telegram', {
      method: 'POST',
      body: { day: reminder.day, useLedgerData: useLedgerData.value },
    })
    sent[reminder.day]++
    feedback.value = `${reminder.label} sent to Telegram. Check your bot chat.`
  } catch (error: unknown) {
    const failure = error as { data?: { data?: { error?: { message?: string } } } }
    feedback.value = failure.data?.data?.error?.message ?? 'The test reminder could not be sent.'
    failed.value = true
  } finally {
    sending.value = null
  }
}
</script>

<template>
  <div class="flex w-full flex-col gap-lg md:max-w-[768px]">
    <PageHeader title="Debug" />
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level="2">Telegram reminders</CardTitle>
      </CardHeader>
      <CardContent class="flex flex-col gap-base">
        <p v-if="email" class="text-muted-foreground">Signed in as {{ email }}</p>
        <FieldGroup>
          <Field orientation="horizontal">
            <Switch
              id="telegram-ledger-data"
              v-model="useLedgerData"
              :disabled="sending !== null"
              aria-describedby="telegram-data-mode"
            />
            <div>
              <FieldLabel for="telegram-ledger-data">Use real ledger data</FieldLabel>
              <FieldDescription id="telegram-data-mode">
                {{
                  useLedgerData
                    ? 'Previous month’s ledger totals.'
                    : 'Dummy turnover and tax amounts.'
                }}
              </FieldDescription>
            </div>
          </Field>
        </FieldGroup>
        <div class="flex flex-wrap gap-sm">
          <ActionButton
            v-for="reminder in reminders"
            :key="reminder.day"
            action="send"
            :label="reminder.label"
            :completed="sent[reminder.day]"
            :loading="sending === reminder.day"
            pending-label="Sending…"
            variant="outline"
            :disabled="sending !== null"
            @click="sendReminder(reminder)"
          />
        </div>
        <p
          v-if="feedback"
          role="status"
          class="flex items-center gap-sm"
          :class="failed ? 'text-destructive' : 'text-muted-foreground'"
        >
          {{ feedback }}
        </p>
      </CardContent>
    </Card>
  </div>
</template>
