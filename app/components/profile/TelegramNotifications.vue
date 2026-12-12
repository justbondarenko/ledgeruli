<script setup lang="ts">
import { ClipboardPaste, Eye, EyeOff, Save, Unplug } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import {
  REMINDER_DAYS,
  telegramConnectionSchema,
  type ReminderDay,
  type TelegramConnectionStatus,
} from '#shared/schemas/telegram'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Switch } from '@/components/ui/switch'

const maskedPlaceholder = '••••••'

const reminderLabels = {
  5: 'Filing window opens',
  10: 'Declaration still unfiled',
  14: 'Declaration due tomorrow',
} satisfies Record<ReminderDay, string>

const {
  data: connection,
  error,
  status,
  refresh,
} = useLazyFetch<TelegramConnectionStatus>('/api/notifications/telegram')
const botToken = ref('')
const chatId = ref('')
const showChatId = ref(false)
const chatIdInput = computed({
  get: () => (showChatId.value ? chatId.value : ''),
  set: (value: string) => {
    chatId.value = value
    showChatId.value = true
  },
})
const errors = ref<{ botToken?: string[]; chatId?: string[] }>({})
const operation = ref<'save' | 'disconnect' | ReminderDay | null>(null)
const useLedgerData = ref(false)
const connected = computed(() => connection.value?.hasBotToken === true)
const busy = computed(() => operation.value !== null)
const hasUnsavedChanges = computed(
  () => Boolean(botToken.value.trim()) || chatId.value.trim() !== (connection.value?.chatId ?? ''),
)
const canTest = computed(() => connected.value && !hasUnsavedChanges.value && !busy.value)

watch(
  connection,
  (saved) => {
    if (saved) chatId.value = saved.chatId ?? ''
    showChatId.value = false
  },
  { immediate: true },
)

async function pasteCredential(field: 'botToken' | 'chatId') {
  let value: string
  try {
    value = (await navigator.clipboard.readText()).trim()
  } catch {
    const inputId = field === 'botToken' ? 'notification-bot-token' : 'notification-chat-id'
    document.getElementById(inputId)?.focus()
    toast.error('Clipboard access is unavailable. Paste directly into the field.')
    return
  }

  if (!value) {
    toast.info('The clipboard is empty.')
    return
  }
  if (busy.value) return

  const destination = field === 'botToken' ? botToken : chatIdInput
  destination.value = value
  errors.value[field] = undefined
}

async function save() {
  if (busy.value) return
  const parsed = telegramConnectionSchema.safeParse({
    botToken: botToken.value,
    chatId: chatId.value,
  })
  errors.value = parsed.success ? {} : parsed.error.flatten().fieldErrors
  if (!parsed.success) return

  operation.value = 'save'
  try {
    connection.value = await $fetch<TelegramConnectionStatus>('/api/notifications/telegram', {
      method: 'PUT',
      body: parsed.data,
    })
    botToken.value = ''
    showSuccessToast('Telegram connection saved.')
  } catch {
    toast.error('The Telegram connection could not be saved.')
  } finally {
    operation.value = null
  }
}

async function disconnect() {
  if (busy.value) return
  operation.value = 'disconnect'
  try {
    connection.value = await $fetch<TelegramConnectionStatus>('/api/notifications/telegram', {
      method: 'DELETE',
    })
    botToken.value = ''
    errors.value = {}
    useLedgerData.value = false
    showSuccessToast('Telegram reminders turned off.')
  } catch {
    toast.error('The Telegram connection could not be removed.')
  } finally {
    operation.value = null
  }
}

const sent = reactive<Record<ReminderDay, number>>({ 5: 0, 10: 0, 14: 0 })

async function sendTest(day: ReminderDay) {
  if (!canTest.value) return
  operation.value = day
  try {
    await $fetch('/api/notifications/telegram/test', {
      method: 'POST',
      body: { day, useLedgerData: useLedgerData.value },
    })
    sent[day]++
    toast(`${day}th reminder sent. Check your Telegram chat.`)
  } catch (error) {
    const failure = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(failure.data?.data?.error?.message ?? 'The test reminder could not be sent.')
  } finally {
    operation.value = null
  }
}
</script>

<template>
  <div class="profile-panels">
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level="2" class="flex items-center gap-sm">
          <img src="/telegram.svg" alt="" width="24" height="24" class="shrink-0" />
          Telegram connection
        </CardTitle>
        <CardDescription>
          Create a bot with
          <a
            class="underline underline-offset-2"
            href="https://t.me/BotFather"
            target="_blank"
            rel="noopener noreferrer"
            >@BotFather</a
          >, then send <code>/start</code> to your bot in a private chat.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="error" class="flex flex-wrap items-center gap-md motion-safe:motion-enter">
          <p role="alert" class="text-destructive">The Telegram connection could not be loaded.</p>
          <RetryButton :pending="status === 'pending'" @retry="refresh()" />
        </div>
        <LoadingSection v-else-if="!connection" path="/telegram" section label="Loading Telegram settings…" />
        <form v-else class="flex flex-col gap-base" autocomplete="off" @submit.prevent="save">
          <FieldGroup>
            <Field :data-invalid="Boolean(errors.botToken)">
              <div class="flex items-center gap-sm">
                <FieldLabel for="notification-bot-token">Bot token</FieldLabel>
                <Badge
                  id="notification-bot-token-status"
                  :variant="connected ? 'secondary' : 'outline'"
                  role="status"
                >
                  {{ connected ? 'Token saved' : 'No token saved' }}
                </Badge>
              </div>
              <InputGroup>
                <InputGroupInput
                  id="notification-bot-token"
                  v-model="botToken"
                  type="text"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  :placeholder="connected ? maskedPlaceholder : undefined"
                  :disabled="busy"
                  :aria-invalid="Boolean(errors.botToken)"
                  aria-describedby="notification-bot-token-status notification-bot-token-help notification-bot-token-feedback"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label="Paste bot token"
                    title="Paste bot token"
                    aria-controls="notification-bot-token"
                    :disabled="busy"
                    @click="pasteCredential('botToken')"
                  >
                    <ClipboardPaste aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription id="notification-bot-token-help">
                {{
                  connected
                    ? 'Paste a new token to replace the saved one.'
                    : 'Paste the token from BotFather.'
                }}
              </FieldDescription>
              <FieldFeedback id="notification-bot-token-feedback" :error="errors.botToken" />
            </Field>
            <Field :data-invalid="Boolean(errors.chatId)">
              <FieldLabel for="notification-chat-id">Chat ID</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="notification-chat-id"
                  v-model="chatIdInput"
                  type="text"
                  inputmode="numeric"
                  autocomplete="off"
                  :placeholder="!showChatId && chatId ? maskedPlaceholder : undefined"
                  :disabled="busy"
                  :aria-invalid="Boolean(errors.chatId)"
                  aria-describedby="notification-chat-id-help notification-chat-id-feedback"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    :aria-label="showChatId ? 'Hide chat ID' : 'Show chat ID'"
                    aria-controls="notification-chat-id"
                    :disabled="busy"
                    @click="showChatId = !showChatId"
                  >
                    <EyeOff v-if="showChatId" aria-hidden="true" />
                    <Eye v-else aria-hidden="true" />
                  </InputGroupButton>
                  <InputGroupButton
                    size="icon-sm"
                    aria-label="Paste chat ID"
                    title="Paste chat ID"
                    aria-controls="notification-chat-id"
                    :disabled="busy"
                    @click="pasteCredential('chatId')"
                  >
                    <ClipboardPaste aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription id="notification-chat-id-help">
                Find <code>message.chat.id</code> in Telegram’s
                <a
                  class="underline underline-offset-2"
                  href="https://core.telegram.org/bots/api#getupdates"
                  target="_blank"
                  rel="noopener noreferrer"
                  >getUpdates</a
                >
                response for your private chat.
              </FieldDescription>
              <FieldFeedback id="notification-chat-id-feedback" :error="errors.chatId" />
            </Field>
          </FieldGroup>
          <div class="flex flex-wrap justify-end gap-sm">
            <ActionButton
              v-if="connected"
              :icon="Unplug"
              label="Disconnect"
              :loading="operation === 'disconnect'"
              pending-label="Disconnecting…"
              variant="destructive"
              :disabled="busy"
              @click="disconnect"
            />
            <ActionButton
              type="submit"
              :icon="Save"
              label="Save connection"
              :loading="operation === 'save'"
              pending-label="Saving…"
              :disabled="busy || (connected && !hasUnsavedChanges)"
            />
          </div>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level="2">Test declaration reminders</CardTitle>
        <CardDescription>
          Reminders start at noon Tbilisi time on the dates below while the previous month’s
          declaration is unfiled. If delivery fails, Ledgeruli retries hourly through 23:00.
        </CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-5">
        <ul class="divide-y divide-border border-y">
          <li
            v-for="day in REMINDER_DAYS"
            :key="day"
            class="flex items-center justify-between gap-sm py-3"
          >
            <div class="flex min-w-0 flex-col">
              <span class="font-medium">{{ reminderLabels[day] }}</span>
              <span class="text-sm text-muted-foreground">{{ day }}th of each month</span>
            </div>
            <ActionButton
              action="send"
              label="Send test"
              :completed="sent[day]"
              :loading="operation === day"
              pending-label="Sending…"
              variant="outline"
              size="sm"
              class="shrink-0"
              :aria-label="`Send test for the ${day}th`"
              :disabled="!canTest"
              @click="sendTest(day)"
            />
          </li>
        </ul>
        <Field orientation="horizontal">
          <Switch
            id="notification-use-ledger"
            v-model="useLedgerData"
            :disabled="!canTest"
            aria-describedby="notification-test-data-help"
          />
          <div>
            <FieldLabel for="notification-use-ledger">Use real ledger data</FieldLabel>
            <FieldDescription id="notification-test-data-help">
              {{
                useLedgerData
                  ? 'Tests send the previous month’s turnover and tax.'
                  : 'Tests send sample turnover and tax amounts.'
              }}
            </FieldDescription>
          </div>
        </Field>
        <p
          v-if="(!connected || hasUnsavedChanges) && connection"
          class="text-sm text-muted-foreground"
        >
          {{
            connected
              ? 'Save your changes to send a test.'
              : 'Save a Telegram connection to send a test.'
          }}
        </p>
      </CardContent>
    </Card>
  </div>
</template>
