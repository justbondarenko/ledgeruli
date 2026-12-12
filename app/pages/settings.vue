<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { vRowChange } from '@/lib/rowChange'
import { Landmark, Pencil, Plus, Star, Trash2 } from '@lucide/vue'
import { computed, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import { showDeleteToast, showSuccessToast } from '@/lib/statusToast'
import type { BankAccount, Profile } from '#shared/schemas/profile'
import { profileInputSchema } from '#shared/schemas/profile'
import EmptyState from '@/components/EmptyState.vue'
import BankAccountDialog from '@/components/profile/BankAccountDialog.vue'
import TelegramNotifications from '@/components/profile/TelegramNotifications.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

useHead({ title: 'Settings' })
const notificationsOpened = ref(false)

const FIELDS = [
  { key: 'legalName', label: 'Legal name', required: true },
  { key: 'taxId', label: 'Tax ID', required: true },
  { key: 'addressLine1', label: 'Address', required: true },
  { key: 'addressLine2', label: 'Address line 2', required: false },
  { key: 'postalCode', label: 'Postal code', required: false },
  { key: 'city', label: 'City', required: true },
  { key: 'country', label: 'Country', required: true },
  { key: 'phone', label: 'Phone', required: false },
  { key: 'email', label: 'Email', required: false },
] as const

type FieldKey = (typeof FIELDS)[number]['key']

const values = reactive<Record<FieldKey, string>>({
  legalName: '',
  taxId: '',
  addressLine1: '',
  addressLine2: '',
  postalCode: '',
  city: '',
  country: '',
  phone: '',
  email: '',
})
const errors = reactive<Record<string, string>>({})
const saving = ref(false)

const { data: profile } = await useFetch<Profile | null>('/api/profile')
if (profile.value) {
  for (const key of Object.keys(values) as FieldKey[]) values[key] = profile.value[key] ?? ''
}

async function saveProfile() {
  if (saving.value) return
  for (const key of Object.keys(errors)) errors[key] = ''

  const parsed = profileInputSchema.safeParse({ ...values })
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = String(issue.path[0] ?? 'form')
      errors[path] ||= issue.message
    }
    return
  }

  saving.value = true
  try {
    profile.value = await $fetch<Profile>('/api/profile', { method: 'PUT', body: parsed.data })
    showSuccessToast('Business details saved.')
  } catch {
    toast.error('The business details could not be saved.')
  } finally {
    saving.value = false
  }
}

const { data: accounts, refresh: refreshAccounts } = await useFetch<BankAccount[]>(
  '/api/bank-accounts',
  { default: () => [] },
)

const dialogOpen = ref(false)
const editing = ref<BankAccount | null>(null)
const deleting = ref<BankAccount | null>(null)
const deleteAccountLabel = computed<string>((previous) => deleting.value?.label ?? previous ?? '')

function openDialog(account: BankAccount | null) {
  editing.value = account
  dialogOpen.value = true
}

const updatingAccounts = reactive(new Set<string>())
async function makeDefault(account: BankAccount) {
  updatingAccounts.add(account.id)
  try {
    await $fetch(`/api/bank-accounts/${account.id}`, {
      method: 'PATCH',
      body: { isDefault: true },
    })
    await refreshAccounts()
    showSuccessToast(`${account.label} is now the default.`)
  } catch {
    toast.error('The default could not be changed.')
  } finally {
    updatingAccounts.delete(account.id)
  }
}

const confirmingDelete = ref(false)
async function confirmDelete() {
  if (!deleting.value) return
  confirmingDelete.value = true
  try {
    await $fetch(`/api/bank-accounts/${deleting.value.id}`, { method: 'DELETE' })
    await refreshAccounts()
    showDeleteToast('Bank account deleted.')
    deleting.value = null
  } catch (error) {
    // The server refuses to remove the last account — an invoice needs somewhere
    // to be paid into — and says so in the message. Close either way: a dialog
    // left open behind the toast reads as a click that did nothing.
    const payload = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(payload.data?.data?.error?.message ?? 'The bank account could not be deleted.')
    deleting.value = null
  } finally {
    confirmingDelete.value = false
  }
}
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <Tabs
      default-value="profile"
      :unmount-on-hide="false"
      class="flex-col gap-lg"
      @update:model-value="(value) => { if (value === 'notifications') notificationsOpened = true }"
    >
      <header data-slot="page-header" class="page-heading">
        <h1 class="sr-only">Settings</h1>
        <TabsList v-segment aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
        </TabsList>
      </header>
      <TabsContent value="profile" as-child>
        <div class="profile-panels">
          <Card>
            <CardHeader>
              <CardTitle>Business details</CardTitle>
              <CardDescription>Printed at the top of every invoice you issue.</CardDescription>
            </CardHeader>
            <CardContent>
              <form class="flex flex-col gap-base" @submit.prevent="saveProfile">
                <div class="feedback-fields grid gap-x-base sm:grid-cols-2">
                  <Field
                    v-for="field in FIELDS"
                    :key="field.key"
                    :data-invalid="Boolean(errors[field.key])"
                  >
                    <FieldLabel :for="`profile-${field.key}`">
                      {{ field.label }}
                      <span v-if="!field.required" class="text-muted-foreground">(optional)</span>
                    </FieldLabel>
                    <Input
                      :id="`profile-${field.key}`"
                      v-model="values[field.key]"
                      :data-testid="`profile-${field.key}`"
                      :aria-invalid="Boolean(errors[field.key])"
                      :aria-describedby="`profile-${field.key}-feedback`"
                    />
                    <FieldFeedback
                      :id="`profile-${field.key}-feedback`"
                      :error="errors[field.key]"
                    />
                  </Field>
                </div>

                <div class="flex justify-end">
                  <ActionButton
                    type="submit"
                    label="Save details"
                    :loading="saving"
                    pending-label="Saving…"
                    data-testid="profile-save"
                  />
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-start justify-between gap-base">
              <div class="flex flex-col gap-1.5">
                <CardTitle>Bank accounts</CardTitle>
                <CardDescription>
                  An invoice is paid into one of these, so at least one has to exist.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                data-testid="add-bank-account"
                @click="openDialog(null)"
              >
                <Plus class="size-4" />
                Add
              </Button>
            </CardHeader>
            <CardContent class="flex flex-col gap-sm">
              <EmptyState
                v-if="accounts.length === 0"
                :icon="Landmark"
                title="No bank accounts yet"
                description="Add the account your clients should transfer to."
                test-id="bank-accounts-empty"
              >
                <Button variant="outline" @click="openDialog(null)">
                  <Plus class="size-4" />
                  Add bank account
                </Button>
              </EmptyState>

              <MotionRows>
                <div
                  v-for="account in accounts"
                  v-row-change="JSON.stringify(account)"
                  :key="account.id"
                  class="bank-account flex items-start justify-between gap-base rounded-lg bg-muted p-base"
                  data-testid="bank-account-row"
                >
                  <div class="flex flex-col gap-xs">
                    <div class="flex items-center gap-sm">
                      <span class="font-medium">{{ account.label }}</span>
                      <span
                        v-if="account.isDefault"
                        class="rounded-full bg-muted px-2 py-0.5 font-sans text-xs font-medium text-muted-foreground"
                        data-testid="default-badge"
                      >
                        Default
                      </span>
                    </div>
                    <span class="text-body-sm text-muted-foreground">
                      {{ account.beneficiary }} · {{ account.bankName }}
                    </span>
                    <span class="tabular-nums text-body-sm text-muted-foreground">
                      {{ account.iban }} · {{ account.swift }}
                    </span>
                  </div>

                  <DropdownMenu>
                    <ActionMenuTrigger
                      :label="`Actions for ${account.label}`"
                      :pending="updatingAccounts.has(account.id)"
                      :pending-label="`Setting ${account.label} as default…`"
                      :data-testid="`bank-actions-${account.label}`"
                    />
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem @click="openDialog(account)">
                        <Pencil class="size-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem v-if="!account.isDefault" @click="makeDefault(account)">
                        <Star class="size-4" />
                        Make default
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" @click="deleting = account">
                        <Trash2 class="size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </MotionRows>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      <TabsContent value="notifications">
        <TelegramNotifications v-if="notificationsOpened" />
      </TabsContent>
      <TabsContent value="about">
        <Card class="max-w-md">
          <CardHeader class="flex flex-row items-center gap-md">
            <img src="/ledgeruli.svg" width="40" height="40" alt="" />
            <div class="grid gap-xs">
              <CardTitle>Ledgeruli</CardTitle>
              <AppVersion class="text-muted-foreground" />
            </div>
          </CardHeader>
        </Card>
      </TabsContent>
    </Tabs>

    <BankAccountDialog v-model:open="dialogOpen" :account="editing" @saved="refreshAccounts()" />

    <Dialog :open="Boolean(deleting)" @update:open="(value) => !value && (deleting = null)">
      <DialogContent class="sm:max-w-[425px]" data-testid="delete-bank-account-dialog">
        <DialogHeader>
          <DangerTitle :pending="confirmingDelete">Delete bank account</DangerTitle>
          <DialogDescription>
            Delete {{ deleteAccountLabel }}? Invoices already issued keep the details they were
            issued with.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="gap-sm sm:gap-0">
          <ActionButton
            action="cancel"
            label="Cancel"
            variant="outline"
            :disabled="confirmingDelete"
            @click="deleting = null"
          />
          <ActionButton
            variant="destructive"
            action="delete"
            label="Delete"
            :loading="confirmingDelete"
            pending-label="Deleting…"
            data-testid="confirm-delete-bank-account"
            @click="confirmDelete"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
