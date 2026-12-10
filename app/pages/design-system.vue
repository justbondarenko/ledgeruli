<script setup lang="ts">
import { CalendarDate } from '@internationalized/date'
import { toast } from 'vue-sonner'
import { formatDate } from '#shared/utils/dates'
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
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

useHead({ title: 'Design system' })

const amount = ref('1200')
const notes = ref('')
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

const rows = [
  { date: '2026-09-01', amount: '1,200.00', currency: 'USD', rate: '2.7045', gel: '3,245.40' },
  { date: '2026-09-08', amount: '850.00', currency: 'EUR', rate: '3.1782', gel: '2,701.47' },
  { date: '2026-09-15', amount: '2,000.00', currency: 'USD', rate: '2.6981', gel: '5,396.20' },
]
</script>

<template>
  <div class="component-gallery flex flex-col gap-xl" data-testid="design-system">
    <PageHeader title="Design system" />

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

    <!-- Buttons -->
    <section aria-labelledby="s-buttons" class="flex flex-col gap-base">
      <h2 id="s-buttons" class="text-heading-md font-heading">Buttons</h2>
      <div class="flex flex-wrap items-center gap-md">
        <Button>Save record</Button>
        <Button variant="outline">Cancel</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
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
      <div class="grid gap-base sm:grid-cols-2">
        <div class="flex flex-col gap-sm">
          <Label for="ds-amount">Amount</Label>
          <Input id="ds-amount" v-model="amount" inputmode="decimal" placeholder="0.00" />
        </div>

        <div class="flex flex-col gap-sm">
          <Label for="ds-currency">Currency</Label>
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
        </div>

        <div class="flex flex-col gap-sm sm:col-span-2">
          <Label for="ds-notes">Notes</Label>
          <Textarea id="ds-notes" v-model="notes" placeholder="Optional" />
        </div>

        <div class="flex flex-col gap-sm">
          <Label for="ds-invalid">Invalid state</Label>
          <Input id="ds-invalid" aria-invalid="true" model-value="-40" />
          <p class="text-label-md text-destructive">Amount must be greater than zero.</p>
        </div>
      </div>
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

        <Dialog>
          <DialogTrigger as-child>
            <Button variant="destructive" data-testid="dialog-trigger">Delete record</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete this record?</DialogTitle>
              <DialogDescription>
                This removes the record and its attachments. It cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose as-child>
                <Button variant="outline">Keep it</Button>
              </DialogClose>
              <DialogClose as-child>
                <Button variant="destructive">Delete</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button
          variant="outline"
          data-testid="toast-trigger"
          @click="toast.success('Record saved', { description: 'Rate 2.7045 · 3,245.40 GEL' })"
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
        <TabsList>
          <TabsTrigger value="usd">USD</TabsTrigger>
          <TabsTrigger value="eur">EUR</TabsTrigger>
        </TabsList>
        <TabsContent value="usd" class="text-body-md pt-base">
          3,200.00 USD across 2 records.
        </TabsContent>
        <TabsContent value="eur" class="text-body-md pt-base">
          850.00 EUR across 1 record.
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
            <CardTitle class="text-xl font-semibold font-heading">11,343.07</CardTitle>
          </CardHeader>
          <CardContent class="text-body-sm text-muted-foreground">Total in GEL</CardContent>
          <CardFooter class="text-label-md text-muted-foreground">3 records</CardFooter>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Tax due at 1%</CardDescription>
            <CardTitle class="text-xl font-semibold font-heading">113.43</CardTitle>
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

    <!-- Skeletons -->
    <section aria-labelledby="s-skeleton" class="flex flex-col gap-base">
      <h2 id="s-skeleton" class="text-heading-md font-heading">Skeleton</h2>
      <div class="flex flex-col gap-sm">
        <Skeleton class="h-10 w-full rounded-full" />
        <Skeleton class="h-24 w-full rounded-md" />
      </div>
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
          class="border-border bg-muted text-label-md flex size-24 items-center justify-center rounded-md border text-center"
          :class="m.cls"
        >
          {{ m.name }}
        </div>
      </div>
    </section>
  </div>
</template>
