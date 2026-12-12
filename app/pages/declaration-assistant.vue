<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  ExternalLink,
  FileCheck2,
  Landmark,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
} from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import type {
  DeclarationAssistantResult,
  DeclarationRecordCheck,
  DeclarationVerificationIssue,
} from '#shared/schemas/declaration-assistant'
import { formatAmount } from '#shared/utils/currency'
import { formatPeriod as monthLabel, MIN_PERIOD, nextMonth } from '#shared/utils/dates'
import { addDecimals, divideDecimals, subtractDecimalsClamped } from '#shared/utils/decimal'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

useHead({ title: 'Declaration Assistant' })

const route = useRoute()
const router = useRouter()
const selectedMonth = ref('')
const result = ref<DeclarationAssistantResult | null>(null)
const loading = ref(false)
const fetchError = ref('')
const stage = ref<1 | 2 | 3 | 4>(1)
const copiedKey = ref('')
const submitting = ref(false)
const { month, returnToFile, filings } = useFilingCalendar()
let reviewRequest: AbortController | undefined
onScopeDispose(() => reviewRequest?.abort())

const monthOptions = computed(() => {
  const values: string[] = []
  let cursor = MIN_PERIOD
  while (cursor <= month.value) {
    values.unshift(cursor)
    cursor = nextMonth(cursor)
  }
  return values
})

function recordDateLabel(date: string) {
  const [year, month, day] = date.split('-')
  return `${day}.${month}.${year}`
}

const canUseValues = computed(() =>
  ['verified', 'empty'].includes(result.value?.verification.status ?? ''),
)

const steps = computed(() => [
  { number: 1, label: 'Choose month' },
  { number: 2, label: 'Verify income' },
  { number: 3, label: 'Fill the return' },
  { number: 4, label: 'Pay and check' },
])

async function reviewMonth() {
  if (!selectedMonth.value || loading.value) return
  const period = selectedMonth.value
  const request = new AbortController()
  reviewRequest = request
  loading.value = true
  fetchError.value = ''
  result.value = null
  stage.value = 2
  try {
    await router.replace({ query: { month: period } })
    const checked = await $fetch<DeclarationAssistantResult>(
      `/api/declaration-assistant/${period}`,
      { signal: request.signal },
    )
    if (!request.signal.aborted) result.value = checked
  } catch (error: unknown) {
    if (request.signal.aborted) return
    const failure = error as { data?: { error?: { message?: string } } }
    fetchError.value =
      failure.data?.error?.message ?? 'The records could not be checked. Try again.'
  } finally {
    if (!request.signal.aborted) loading.value = false
  }
}

function onMonthChange() {
  reviewRequest?.abort()
  loading.value = false
  result.value = null
  stage.value = 1
  fetchError.value = ''
  router.replace({ query: { month: selectedMonth.value } })
}

function copyText(key: string, text: string) {
  navigator.clipboard.writeText(text)
  copiedKey.value = key
  window.setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = ''
  }, 2000)
}

function formatEntryAmount(value: string) {
  const [whole, fraction = ''] = divideDecimals(value, '1', 2).split('.')
  return `${whole}.${fraction.padEnd(2, '0')}`
}

const fieldsToEnter = computed(() => {
  const fields = result.value?.fields
  if (!fields) return []
  return [
    { number: '18', value: fields.field18, note: 'Cash register' },
    { number: '19', value: fields.field19, note: 'POS terminal' },
    { number: '20', value: fields.field20, note: 'Income received in your bank account' },
    { number: '21', value: fields.field21, note: 'Other forms of payment' },
    { number: '25', value: fields.field25, note: 'Exempt income' },
  ].map((field) => ({ ...field, amount: formatEntryAmount(field.value) }))
})

const field15Check = computed(() => {
  const fields = result.value?.fields
  if (!fields) return null
  const before = formatEntryAmount(subtractDecimalsClamped(fields.field15, fields.field20))
  const after = formatEntryAmount(addDecimals(before, formatEntryAmount(fields.field20)))
  return { before, after }
})

async function markSubmitted() {
  if (!result.value || submitting.value) return
  submitting.value = true
  try {
    await $fetch(`/api/filings/${result.value.month}`, { method: 'PUT' })
    stage.value = 4
    await refreshNuxtData('filings')
  } catch {
    toast.error('The declaration could not be marked as filed. Try again.')
  } finally {
    submitting.value = false
  }
}

function issueLabel(issue: DeclarationVerificationIssue) {
  if (issue === 'rate_changed') return 'The saved NBG rate differs from the current NBG response.'
  if (issue === 'valid_from_changed') return 'The NBG rate validity date changed.'
  return 'The saved GEL conversion does not match the amount and verified rate.'
}

function checkLabel(record: DeclarationRecordCheck) {
  if (record.status === 'verified') return 'Verified'
  if (record.status === 'mismatch') return 'Mismatch'
  return 'Not checked'
}

onMounted(async () => {
  const requestedMonth = typeof route.query.month === 'string' ? route.query.month : ''
  if (monthOptions.value.includes(requestedMonth)) {
    selectedMonth.value = requestedMonth
    reviewMonth()
  } else {
    await filings
    if (!selectedMonth.value && monthOptions.value.includes(returnToFile.value.period)) {
      selectedMonth.value = returnToFile.value.period
    }
  }
})
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <DeclarationHero
      context="Declaration Assistant"
      :period="selectedMonth || returnToFile.period"
      :review="result"
      :review-failed="Boolean(fetchError)"
      :marked-filed="stage === 4"
    >
      <Button
        v-if="stage === 1"
        size="lg"
        :disabled="!selectedMonth"
        data-testid="assistant-review-button"
        @click="reviewMonth"
      >
        Check this month
      </Button>
      <Select v-model="selectedMonth" :disabled="submitting" @update:model-value="onMonthChange">
        <SelectTrigger
          aria-label="Reporting month"
          class="hero-period-select"
          data-testid="assistant-month-select"
          >Change income month</SelectTrigger
        >
        <SelectContent position="popper" align="start">
          <SelectGroup>
            <SelectItem v-for="period in monthOptions" :key="period" :value="period">{{
              monthLabel(period)
            }}</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <NuxtLink to="/declarations">Filed declarations</NuxtLink>
    </DeclarationHero>

    <nav class="filing-progress" aria-label="Declaration progress">
      <ol class="grid grid-cols-4 gap-1">
        <li
          v-for="item in steps"
          :key="item.number"
          :aria-current="item.number === stage ? 'step' : undefined"
          class="flex min-w-0 items-center gap-sm"
          :class="item.number <= stage ? 'text-foreground' : 'text-muted-foreground'"
        >
          <span
            class="flex size-6 shrink-0 items-center justify-center rounded-full border text-label-md font-semibold"
            :class="
              item.number < stage
                ? 'border-success bg-success text-success-foreground'
                : item.number === stage
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border'
            "
          >
            <Check v-if="item.number < stage" class="size-3.5" />
            <template v-else>{{ item.number }}</template>
          </span>
          <span class="step-label text-label-md">{{ item.label }}</span>
        </li>
      </ol>
    </nav>

    <section v-if="stage === 2" class="flex flex-col gap-lg" data-testid="assistant-review-step">
      <div class="flex flex-wrap items-start justify-between gap-base">
        <div>
          <h2 class="font-heading text-xl font-semibold">
            Verify {{ selectedMonth ? monthLabel(selectedMonth) : 'the month' }}
          </h2>
          <p class="mt-xs text-body-sm text-muted-foreground">
            Stored rates and GEL conversions are checked against a fresh NBG response.
          </p>
        </div>
      </div>

      <div v-if="loading" class="grid gap-md" data-testid="assistant-loading">
        <Skeleton class="h-24 w-full rounded-xl" />
        <Skeleton class="h-40 w-full rounded-xl" />
      </div>

      <Alert v-else-if="fetchError" variant="destructive" data-testid="assistant-fetch-error">
        <CircleAlert class="size-4" />
        <AlertTitle>Could not verify this month</AlertTitle>
        <AlertDescription class="flex flex-col gap-sm">
          <span>{{ fetchError }}</span>
          <Button variant="outline" class="w-fit" @click="reviewMonth">
            <RefreshCw class="size-4" />
            Try again
          </Button>
        </AlertDescription>
      </Alert>

      <template v-else-if="result">
        <Alert
          v-if="result.verification.status === 'verified'"
          data-testid="assistant-verification-success"
        >
          <CheckCircle2 class="size-4 text-success" />
          <AlertTitle>All {{ result.records.length }} records match NBG</AlertTitle>
          <AlertDescription>
            Rates, validity dates, and GEL conversions were checked again just now.
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="result.verification.status === 'empty'"
          data-testid="assistant-verification-empty"
        >
          <CheckCircle2 class="size-4" />
          <AlertTitle>No income records for this month</AlertTitle>
          <AlertDescription>
            You still need to file a zero-turnover return while the IE is active. With no income to
            add, Field 15 keeps the total from earlier declarations this year.
          </AlertDescription>
        </Alert>

        <Alert v-else variant="destructive" data-testid="assistant-verification-problem">
          <TriangleAlert class="size-4" />
          <AlertTitle>
            {{
              result.verification.mismatchCount > 0
                ? 'Some records need attention'
                : 'NBG verification is incomplete'
            }}
          </AlertTitle>
          <AlertDescription>
            Declaration values stay locked until every record is verified. Correct mismatches or
            retry when NBG is available.
          </AlertDescription>
        </Alert>

        <div
          v-if="result.records.length"
          class="overflow-x-auto rounded-xl border border-border bg-card"
        >
          <table
            class="responsive-table w-full min-w-[800px] border-collapse text-left text-body-sm"
          >
            <thead class="bg-muted/70">
              <tr>
                <th class="px-base py-md font-semibold">Date</th>
                <th class="px-base py-md text-right font-semibold">Amount</th>
                <th class="px-base py-md text-right font-semibold">Saved rate</th>
                <th class="px-base py-md text-right font-semibold">Fresh NBG rate</th>
                <th class="px-base py-md text-right font-semibold">GEL amount</th>
                <th class="px-base py-md font-semibold">Check</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="record in result.records" :key="record.id">
                <td data-label="Date" class="px-base py-md align-top font-medium whitespace-nowrap">
                  {{ recordDateLabel(record.date) }}
                </td>
                <td
                  data-label="Amount"
                  class="px-base py-md text-right align-top tabular-nums whitespace-nowrap"
                >
                  {{ formatAmount(record.amount) }} {{ record.currency }}
                </td>
                <td data-label="Saved rate" class="px-base py-md text-right align-top tabular-nums">
                  {{ record.storedRate }}
                </td>
                <td
                  data-label="Fresh NBG rate"
                  class="px-base py-md text-right align-top tabular-nums"
                >
                  {{ record.freshRate ?? '—' }}
                </td>
                <td data-label="GEL amount" class="px-base py-md text-right align-top tabular-nums">
                  ₾ {{ formatAmount(record.storedGelAmount) }}
                </td>
                <td data-label="Check" class="px-base py-md align-top">
                  <span
                    class="inline-flex items-center gap-xs font-medium"
                    :class="record.status === 'verified' ? 'text-success' : 'text-destructive'"
                  >
                    <CheckCircle2 v-if="record.status === 'verified'" class="size-4" />
                    <TriangleAlert v-else class="size-4" />
                    {{ checkLabel(record) }}
                  </span>
                  <ul
                    v-if="record.issues.length"
                    class="mt-sm max-w-[280px] space-y-xs text-label-md text-muted-foreground"
                  >
                    <li v-for="issue in record.issues" :key="issue">{{ issueLabel(issue) }}</li>
                  </ul>
                  <p
                    v-if="record.error"
                    class="mt-sm max-w-[280px] text-label-md text-muted-foreground"
                  >
                    {{ record.error }}
                  </p>
                  <NuxtLink
                    v-if="record.status === 'mismatch'"
                    :to="{ path: '/ledger', query: { month: result.month, record: record.id } }"
                    class="mt-sm inline-block font-medium underline underline-offset-4"
                  >
                    Review record
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap justify-end gap-sm">
          <Button
            v-if="!canUseValues"
            variant="outline"
            data-testid="assistant-retry-verification"
            @click="reviewMonth"
          >
            <RefreshCw class="size-4" />
            Check again
          </Button>
          <Button
            :disabled="!canUseValues"
            data-testid="assistant-continue-values"
            @click="stage = 3"
          >
            Use verified values
            <ArrowRight class="size-4" />
          </Button>
        </div>
      </template>
    </section>

    <section
      v-else-if="stage === 3 && result"
      class="flex flex-col gap-xl"
      data-testid="assistant-values-step"
    >
      <div class="rounded-xl border border-border bg-card p-base">
        <h2 class="font-heading text-xl font-semibold">Fill the return on rs.ge</h2>
        <ol class="mt-md ml-lg list-decimal space-y-sm pl-sm marker:font-semibold">
          <li>
            Open
            <a
              class="font-medium underline underline-offset-4"
              href="https://eservices.rs.ge"
              target="_blank"
              rel="noreferrer"
              >eservices.rs.ge<span class="sr-only"> (opens in a new tab)</span></a
            >
            and choose <strong>Declarations</strong> from the white squares menu.
          </li>
          <li>Choose <strong>Monthly → Small Business Income Declaration → New return</strong>.</li>
          <li>
            Select {{ monthLabel(result.month) }}, tick <strong>Autofill</strong>, and enter the
            amounts below. Recheck Field 15 after entering Field 20.
          </li>
          <li>Choose <strong>Next → Send</strong>.</li>
        </ol>
      </div>

      <div class="grid gap-lg lg:grid-cols-[minmax(0,1fr)_320px]">
        <DeclarationEntryValues
          :period="monthLabel(result.month)"
          :fields="fieldsToEnter"
          :field-15="field15Check"
        />

        <Card variant="accent" class="self-start">
          <CardHeader>
            <CardTitle>Expected tax</CardTitle>
          </CardHeader>
          <CardContent>
            <p class="tabular-nums text-2xl font-semibold">
              ₾ <AnimatedNumber :value="formatAmount(result.fields.expectedField26)" />
            </p>
            <p class="mt-xs text-label-md text-muted-foreground">
              Field 26 should fill automatically at 1%.
            </p>
          </CardContent>
        </Card>
      </div>

      <div class="flex flex-wrap justify-between gap-sm">
        <Button variant="ghost" @click="stage = 2">
          <ArrowLeft class="size-4" />
          Back to verification
        </Button>
        <Button :disabled="submitting" data-testid="assistant-submitted" @click="markSubmitted">
          <LoaderCircle v-if="submitting" class="size-4 animate-spin" />
          <FileCheck2 v-else class="size-4" />
          I submitted the return
        </Button>
      </div>
    </section>

    <section
      v-else-if="stage === 4 && result"
      class="flex flex-col gap-xl"
      data-testid="assistant-payment-step"
    >
      <Alert>
        <CheckCircle2 class="size-4 text-success" />
        <AlertTitle>{{ monthLabel(result.month) }} marked as filed</AlertTitle>
        <AlertDescription
          >Pay the tax, then confirm that the balance reached rs.ge.</AlertDescription
        >
      </Alert>

      <div>
        <h2 class="font-heading text-xl font-semibold">
          Pay ₾ <AnimatedNumber :value="formatAmount(result.totals.taxDueGel)" />
        </h2>
        <p class="mt-xs text-body-sm text-muted-foreground">
          Use either rs.ge or a Georgian bank treasury transfer.
        </p>
      </div>

      <div class="grid gap-md md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Pay in rs.ge</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-base">
            <p class="text-body-sm text-muted-foreground">
              Open Accounting, choose Pay, and continue through Epay.ge.
            </p>
            <Button as-child variant="outline" class="w-fit">
              <a href="https://eservices.rs.ge/Accounting.aspx" target="_blank" rel="noreferrer">
                Open Accounting
                <ExternalLink class="size-4" />
              </a>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Pay from TBC</CardTitle></CardHeader>
          <CardContent class="text-body-sm">
            <p class="text-muted-foreground">
              Transfers → To treasury → New tax payment → For other
            </p>
            <div class="mt-base flex items-center justify-between rounded-lg bg-muted px-md py-sm">
              <span>Treasury code</span>
              <button
                class="inline-flex items-center gap-xs tabular-nums font-semibold"
                @click="copyText('treasury', '101001000')"
              >
                101001000
                <Check v-if="copiedKey === 'treasury'" class="size-4 text-success" />
                <Copy v-else class="size-4" />
              </button>
            </div>
            <p class="mt-sm text-label-md text-muted-foreground">
              Confirm the code with your legal adviser. A wrong code can be treated as unpaid.
            </p>
          </CardContent>
        </Card>
      </div>

      <div class="rounded-xl border border-border bg-card p-base">
        <div class="flex items-start gap-sm">
          <Landmark class="mt-0.5 size-5 text-muted-foreground" />
          <div>
            <h3 class="font-heading font-semibold">Check again tomorrow</h3>
            <p class="mt-xs text-body-sm text-muted-foreground">
              On the rs.ge Accounting page, “Current tax debt” should be GEL 0.
            </p>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-sm">
        <Button as-child variant="outline">
          <NuxtLink :to="{ path: '/ledger', query: { month: result.month } }">
            <CalendarDays class="size-4" />
            View month in Ledger
          </NuxtLink>
        </Button>
        <Button as-child variant="ghost">
          <NuxtLink to="/help/monthly-small-business-declaration">Read the full guide</NuxtLink>
        </Button>
      </div>
    </section>
  </div>
</template>
