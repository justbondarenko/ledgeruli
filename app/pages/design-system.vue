<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { CalendarDate } from '@internationalized/date'
import { CircleAlert, Play } from '@lucide/vue'
import { useTimeoutFn } from '@vueuse/core'
import { formatDate } from '#shared/utils/dates'
import { showDeleteToast, showSuccessToast } from '@/lib/statusToast'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel, FieldDescription } from '@/components/ui/field'
import { positiveDecimalSchema } from '#shared/schemas/record'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

useHead({ title: 'Design system' })

const amount = ref('1200')
const notes = ref('')
const selectedDate = ref('2026-09-19')
const exampleAmount = ref('-40')
const invalid = computed(
  () => !positiveDecimalSchema.safeParse(String(exampleAmount.value)).success,
)
const currency = ref('USD')
const calendarValue = ref(new CalendarDate(2026, 9, 19)) as Ref<CalendarDate>

const typeScale = [
  { token: 'Section heading', cls: 'text-heading-md', note: '24 / 500' },
  { token: 'Card heading', cls: 'text-heading-sm', note: '20 / 500' },
  { token: 'Body', cls: 'text-body-md', note: '16 / 400' },
  { token: 'Supporting text', cls: 'text-body-sm', note: '14 / 400' },
  { token: 'Label', cls: 'text-label-md font-medium', note: '13 / 500' },
  {
    token: 'Financial figures',
    cls: 'text-xl font-medium tabular-nums',
    note: '20 / 500, tabular',
  },
]

const swatches = [
  { name: 'background', cls: 'bg-background' },
  { name: 'foreground', cls: 'bg-foreground' },
  { name: 'muted', cls: 'bg-muted' },
  { name: 'muted-foreground', cls: 'bg-muted-foreground' },
  { name: 'primary', cls: 'bg-primary' },
  { name: 'Cobalt', cls: 'bg-cobalt' },
  { name: 'secondary', cls: 'bg-secondary' },
  { name: 'accent', cls: 'bg-accent' },
  { name: 'border', cls: 'bg-border' },
  { name: 'destructive', cls: 'bg-destructive' },
  { name: 'success', cls: 'bg-success' },
]

const spacing = ['xs', 'sm', 'md', 'base', 'lg', 'xl', '2xl', '3xl']
const radii = [
  { name: 'sm', cls: 'rounded-sm' },
  { name: 'md', cls: 'rounded-md' },
  { name: 'lg', cls: 'rounded-lg' },
  { name: 'xl', cls: 'rounded-xl' },
  { name: 'full', cls: 'rounded-full' },
]

const motions = [
  { name: 'motion-enter', cls: 'motion-enter' },
  { name: 'motion-enter-up', cls: 'motion-enter-up' },
  { name: 'motion-exit', cls: 'motion-exit' },
  { name: 'motion-attention', cls: 'motion-attention' },
]
const motionKey = ref(0)
const deleteOpen = ref(false)
const { start: deleteSample, stop: cancelSample, isPending: deleting } = useTimeoutFn(
  () => {
    deleteOpen.value = false
    showDeleteToast('Sample record deleted.')
  },
  1200,
  { immediate: false },
)
watch(deleteOpen, (open) => {
  if (!open) cancelSample()
})

const loaderTypes = { data: 'Data', form: 'Form', button: 'Button' }
const loader = ref<keyof typeof loaderTypes>('data')
const examples = {
  instant: { label: 'Instant', duration: 50 },
  delayed: { label: 'Delayed', duration: 1200 },
  failure: { label: 'Simulate failure', duration: 900 },
  retry: { label: 'Retry', duration: 900 },
}
type Example = keyof typeof examples
const request = ref<Example | null>(null)
const result = ref<'success' | 'failure' | null>(null)
const showLoader = useDelayedLoading(() => request.value !== null)
const { start } = useTimeoutFn(
  () => {
    result.value = request.value === 'failure' ? 'failure' : 'success'
    request.value = null
  },
  () => (request.value ? examples[request.value].duration : 0),
  { immediate: false },
)

function chooseLoader(value: unknown) {
  if (value === 'button' || value === 'form' || value === 'data') {
    loader.value = value
    result.value = null
  }
}

function unavailable(example: Example) {
  return !!request.value || (example === 'retry' && result.value !== 'failure')
}

function runExample(example: Example) {
  if (unavailable(example)) return
  request.value = example
  result.value = null
  start()
}

const rows = [
  { date: '2026-09-01', amount: '1,200.00', currency: 'USD', rate: '2.7045', gel: '3,245.40' },
  { date: '2026-09-08', amount: '850.00', currency: 'EUR', rate: '3.1782', gel: '2,701.47' },
  { date: '2026-09-15', amount: '2,000.00', currency: 'USD', rate: '2.6981', gel: '5,396.20' },
]
</script>

<template>
  <div class="component-gallery flex flex-col gap-xl" data-testid="design-system">
    <PageHeader title="Design system" />

    <DesignSystemTools />
    <DesignSystemPages />
    <DesignSystemNumbers />
    <DesignSystemStates />
    <DesignSystemControls />

    <!-- Buttons -->
    <section aria-labelledby="s-buttons" class="flex flex-col gap-base">
      <h2 id="s-buttons" class="text-heading-md font-heading">Buttons</h2>
      <DesignSystemActions />
      <div class="flex flex-wrap items-center gap-md">
        <Button>Primary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="link">Link</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div class="flex flex-wrap items-center gap-md">
        <Button size="xs">xs</Button>
        <Button size="sm">sm</Button>
        <Button size="default">default</Button>
        <Button size="lg">lg</Button>
      </div>
    </section>

    <!-- Form controls -->
    <section aria-labelledby="s-form" class="flex flex-col gap-base">
      <h2 id="s-form" class="text-heading-md font-heading">Form controls</h2>
      <FieldGroup class="grid sm:grid-cols-2">
        <Field>
          <FieldLabel for="ds-amount">Amount</FieldLabel>
          <Input id="ds-amount" v-model="amount" inputmode="decimal" placeholder="0.00" />
        </Field>

        <Field>
          <FieldLabel for="ds-currency">Currency</FieldLabel>
          <Select v-model="currency">
            <SelectTrigger id="ds-currency" class="w-full">
              <SelectValue placeholder="Select a currency" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field class="sm:col-span-2">
          <FieldLabel for="ds-notes">Notes</FieldLabel>
          <Textarea id="ds-notes" v-model="notes" placeholder="Optional" />
        </Field>

        <Field>
          <FieldLabel for="ds-picker">Payment date</FieldLabel>
          <DatePicker id="ds-picker" v-model="selectedDate" />
          <FieldDescription>Choose a day to close the calendar.</FieldDescription>
        </Field>
        <Field :data-invalid="invalid">
          <FieldLabel for="ds-invalid">Amount validation</FieldLabel>
          <Input
            id="ds-invalid"
            v-model="exampleAmount"
            :aria-invalid="invalid"
            aria-describedby="ds-validation"
          />
          <FieldFeedback
            id="ds-validation"
            :error="invalid ? 'Enter an amount greater than zero.' : ''"
            hint="Valid amount"
          />
        </Field>
      </FieldGroup>
      <DesignSystemRatePreview :amount="amount" :currency="currency" :date="selectedDate" />
    </section>

    <!-- Overlays -->
    <section aria-labelledby="s-overlays" class="flex flex-col gap-base">
      <h2 id="s-overlays" class="text-heading-md font-heading">Overlays</h2>
      <div class="flex flex-wrap items-center gap-md">
        <Popover>
          <PopoverTrigger as-child>
            <Button variant="outline" data-testid="popover-trigger">Open popover</Button>
          </PopoverTrigger>
          <PopoverContent class="w-auto p-0">
            <Calendar v-model="calendarValue" />
          </PopoverContent>
        </Popover>

        <Dialog v-model:open="deleteOpen">
          <DialogTrigger as-child>
            <Button variant="destructive" data-testid="dialog-trigger">Delete record</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DangerTitle :pending="deleting">Delete this record?</DangerTitle>
              <DialogDescription>
                This removes the record and its attachments. It cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose as-child>
                <Button variant="outline" :disabled="deleting">Keep it</Button>
              </DialogClose>
              <ActionButton
                action="delete"
                label="Delete"
                variant="destructive"
                :loading="deleting"
                pending-label="Deleting…"
                @click="deleteSample()"
              />
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button
          variant="outline"
          data-testid="toast-trigger"
          @click="showSuccessToast('Record saved', 'Rate 2.7045 · 3,245.40 GEL')"
        >
          Show toast
        </Button>
      </div>
    </section>

    <!-- Calendar, inline -->
    <section aria-labelledby="s-calendar" class="flex flex-col gap-base">
      <h2 id="s-calendar" class="text-heading-md font-heading">Calendar</h2>
      <Calendar v-model="calendarValue" class="border-border w-fit rounded-md border p-base" />
    </section>

    <!-- Tabs -->
    <section aria-labelledby="s-tabs" class="flex flex-col gap-base">
      <h2 id="s-tabs" class="text-heading-md font-heading">Tabs</h2>
      <Tabs default-value="usd">
        <TabsList v-segment>
          <TabsTrigger value="usd">USD</TabsTrigger>
          <TabsTrigger value="eur">EUR</TabsTrigger>
        </TabsList>
        <TabsContent value="usd" class="text-body-md pt-base">
          <AnimatedNumber value="3,200.00 USD across 2 records." />
        </TabsContent>
        <TabsContent value="eur" class="text-body-md pt-base">
          <AnimatedNumber value="850.00 EUR across 1 record." />
        </TabsContent>
      </Tabs>
    </section>

    <!-- Cards -->
    <section aria-labelledby="s-cards" class="flex flex-col gap-base">
      <h2 id="s-cards" class="text-heading-md font-heading">Cards</h2>
      <div class="grid gap-base sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>September 2026</CardDescription>
            <CardTitle class="text-xl font-semibold font-heading"><AnimatedNumber value="11,343.07" /></CardTitle>
          </CardHeader>
          <CardContent class="text-body-sm text-muted-foreground">Total in GEL</CardContent>
          <CardFooter class="text-label-md text-muted-foreground">
            3 records
          </CardFooter>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Tax due at 1%</CardDescription>
            <CardTitle class="text-xl font-semibold font-heading"><AnimatedNumber value="113.43" /></CardTitle>
          </CardHeader>
          <CardContent class="text-body-sm text-muted-foreground">GEL only</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Loading</CardTitle>
          </CardHeader>
          <CardContent class="flex flex-col gap-sm">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-2/3" />
            <Skeleton class="h-4 w-1/2" />
          </CardContent>
        </Card>
      </div>
    </section>

    <DesignSystemRecords />
    <DesignSystemSteps />

    <!-- Table -->
    <section aria-labelledby="s-table" class="flex flex-col gap-base">
      <h2 id="s-table" class="text-heading-md font-heading">Table</h2>
      <div class="border-border overflow-x-auto rounded-md border">
        <Table>
          <TableCaption>Records for September 2026</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead class="text-right">Amount</TableHead>
              <TableHead>Currency</TableHead>
              <TableHead class="text-right">Rate</TableHead>
              <TableHead class="text-right">GEL</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="r in rows" :key="r.date">
              <TableCell>{{ formatDate(r.date) }}</TableCell>
              <TableCell class="text-mono-sm text-right tabular-nums">{{ r.amount }}</TableCell>
              <TableCell>{{ r.currency }}</TableCell>
              <TableCell class="text-mono-sm text-right tabular-nums">{{ r.rate }}</TableCell>
              <TableCell class="text-mono-sm text-right tabular-nums">{{ r.gel }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>

    <DesignSystemAnalytics />

    <!-- Skeletons -->
    <section aria-labelledby="s-skeleton" class="flex flex-col gap-base">
      <h2 id="s-skeleton" class="text-heading-md font-heading">Skeleton</h2>
      <DesignSystemSkeletons />
    </section>

    <DesignSystemAnimatedIcons />

    <section aria-labelledby="s-loading" class="flex flex-col gap-base">
      <h2 id="s-loading" class="text-heading-md font-heading">Loading states</h2>
      <p class="text-body-sm text-muted-foreground">
        Try a simulated request. Controls respond immediately. The loader appears after
        {{ LOADER_DELAY_MS }} ms if the request is still running.
      </p>
      <Card>
        <CardContent class="flex flex-col gap-base">
          <ToggleGroup v-segment
            type="single"
            variant="outline"
            aria-label="Loader placement"
            :model-value="loader"
            :disabled="!!request"
            @update:model-value="chooseLoader"
          >
            <ToggleGroupItem v-for="(label, kind) in loaderTypes" :key="kind" :value="kind">
              {{ label }}
            </ToggleGroupItem>
          </ToggleGroup>
          <div
            role="group"
            aria-label="Request examples"
            :aria-busy="!!request"
            class="flex flex-wrap gap-sm"
          >
            <Button
              v-for="(example, id) in examples"
              :key="id"
              :variant="id === 'retry' ? 'default' : 'outline'"
              :aria-disabled="unavailable(id)"
              class="aria-disabled:pointer-events-none"
              :class="{ 'opacity-50': unavailable(id) && request !== id }"
              @click="runExample(id)"
            >
              <ActionIcon
                v-if="loader === 'button'"
                :icon="Play"
                :loading="showLoader && request === id"
              />
              {{ example.label }}
            </Button>
          </div>
          <p
            role="status"
            class="text-body-sm flex min-h-6 items-center gap-sm"
            :class="result === 'failure' ? 'text-destructive' : 'text-muted-foreground'"
          >
            <template v-if="showLoader">
              <StatusIcon v-if="loader !== 'button'" :kind="loader" class="size-5" />
              <template v-if="request === 'retry'">Retrying…</template>
              <template v-else-if="loader === 'form'">Fetching rate…</template>
              <template v-else-if="loader === 'button'">Saving…</template>
              <template v-else>Loading…</template>
            </template>
            <template v-else-if="result === 'failure'">
              <CircleAlert aria-hidden="true" class="size-4" />
              Request failed. Try again.
            </template>
            <template v-else-if="result === 'success'">
              <StatusIcon kind="success" class="text-success size-5" />
              <template v-if="loader === 'form'">1 USD = <AnimatedNumber value="2.7045" /> GEL</template>
              <template v-else>Request complete.</template>
            </template>
          </p>
        </CardContent>
      </Card>
      <p class="text-body-sm text-muted-foreground">
        Mark the updating controls as busy. Keep one status message outside the busy group so screen
        readers announce each change once. Hide decorative icons from screen readers. With reduced
        motion, keep the same text and use static indicators.
      </p>
    </section>

    <!-- Motion -->
    <section aria-labelledby="s-motion" class="flex flex-col gap-base">
      <h2 id="s-motion" class="text-heading-md font-heading">Motion</h2>
      <p class="text-body-sm text-muted-foreground">
        Pages and overlays use short fades and small movements. Reduced motion follows the device
        preference.
      </p>
      <div class="flex flex-wrap items-center gap-base">
        <Button variant="outline" data-testid="replay-motion" @click="motionKey++">Replay</Button>
        <div
          v-for="m in motions"
          :key="`${m.name}-${motionKey}`"
          class="text-label-md flex flex-col items-center gap-sm"
        >
          <span class="size-12 rounded-lg bg-cobalt" :class="m.cls" />
          {{ m.name }}
        </div>
      </div>
    </section>
    <!-- Colours -->
    <section aria-labelledby="s-colors" class="flex flex-col gap-base">
      <h2 id="s-colors" class="text-heading-md font-heading">Colours</h2>
      <p class="text-body-sm text-muted-foreground">
        The ledger and forms use white surfaces in light mode and charcoal surfaces in dark mode.
        Cobalt marks the brand, featured figures and keyboard focus.
      </p>
      <ul class="grid grid-cols-2 gap-base sm:grid-cols-5">
        <li v-for="s in swatches" :key="s.name" class="flex flex-col gap-xs">
          <div class="border-border h-16 rounded-md border" :class="s.cls" />
          <span class="text-label-md">{{ s.name }}</span>
        </li>
      </ul>
    </section>

    <!-- Typography -->
    <section aria-labelledby="s-type" class="flex flex-col gap-base">
      <h2 id="s-type" class="text-heading-md font-heading">Typography</h2>
      <p class="text-body-sm text-muted-foreground">
        Inter uses optical sizing for headings and tabular figures for financial values.
      </p>
      <ul class="flex flex-col gap-md">
        <li v-for="t in typeScale" :key="t.token" class="border-border border-b pb-md">
          <div :class="t.cls">{{ t.token }} — 3,245.40 GEL</div>
          <span class="text-label-md text-muted-foreground">{{ t.note }}</span>
        </li>
      </ul>
    </section>

    <!-- Spacing and radii -->
    <section aria-labelledby="s-layout" class="flex flex-col gap-base">
      <h2 id="s-layout" class="text-heading-md font-heading">Spacing and radii</h2>
      <div class="flex flex-col gap-xs">
        <div v-for="s in spacing" :key="s" class="flex items-center gap-md">
          <span class="text-label-md w-12 shrink-0">{{ s }}</span>
          <div class="bg-foreground h-3" :style="{ width: `var(--spacing-${s})` }" />
        </div>
      </div>
      <p class="text-body-sm text-muted-foreground">
        Fields use 12px corners, cards use 20px, and the Home banner sits in a 28px frame. Action
        buttons are pill-shaped.
      </p>
      <ul class="flex flex-wrap gap-base">
        <li v-for="r in radii" :key="r.name" class="flex flex-col items-center gap-xs">
          <div class="bg-muted border-border size-20 border" :class="r.cls" />
          <span class="text-label-md">{{ r.name }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
