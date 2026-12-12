<script setup lang="ts">
import { Bell, ChevronDown, CircleAlert, CircleHelp, Info, Star } from '@lucide/vue'
import { useTimeoutFn } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Sheet,
  SheetContent,
  SheetClose,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
  SheetFooter,
} from '@/components/ui/sheet'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

const reminders = ref(true)
const compact = ref(false)
const currency = ref('USD')
const ledgerPeriod = ref('')
const filter = ref('All')
const warning = ref(true)
const { start: retryRate, isPending: retryingRate } = useTimeoutFn(
  () => {
    warning.value = false
  },
  1200,
  { immediate: false },
)
const preview = ref(false)
const attachment = {
  id: 'sample',
  filename: 'declaration-calendar.webp',
  contentType: 'image/webp',
  size: 0,
}
const statuses = ['draft', 'issued', 'paid', 'void'] as const
</script>

<template>
  <section aria-labelledby="s-menus" class="flex flex-col gap-base">
    <h2 id="s-menus" class="text-heading-md">Dropdowns and menus</h2>
    <div class="flex flex-col gap-sm">
      <h3 id="ledger-period-label" class="text-body-sm font-medium">Ledger month and year</h3>
      <div class="filter-bar" role="group" aria-labelledby="ledger-period-label">
        <LedgerMonthFilter v-model="ledgerPeriod" :available-months="['2026-09', '2026-10']" />
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-md">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="outline"
            >Currency · {{ currency }} <ChevronDown data-icon="inline-end"
          /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Currency</DropdownMenuLabel>
          <DropdownMenuRadioGroup v-model="currency">
            <DropdownMenuRadioItem v-for="code in ['USD', 'EUR']" :key="code" :value="code">{{
              code
            }}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="outline">Actions <ChevronDown data-icon="inline-end" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent class="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuItem @select="preview = true">Preview file</DropdownMenuItem>
            <DropdownMenuItem disabled>Mark as paid</DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Export as</DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent>
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      v-for="format in ['PDF', 'CSV']"
                      :key="format"
                      @select="showSuccessToast(format + ' preview selected')"
                      >{{ format }}</DropdownMenuItem
                    >
                  </DropdownMenuGroup>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant="destructive" @select="toast('Sample discarded')"
              >Discard</DropdownMenuItem
            >
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger as-child>
            <Button size="icon" variant="ghost" aria-label="Menu help"><CircleHelp /></Button>
          </TooltipTrigger>
          <TooltipContent>Use the arrow keys to explore menu items.</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  </section>
  <section aria-labelledby="s-switches" class="flex flex-col gap-base">
    <h2 id="s-switches" class="text-heading-md">Switches and toggles</h2>
    <div class="grid gap-lg md:grid-cols-2">
      <FieldGroup>
        <Field orientation="horizontal">
          <Switch id="ds-reminders" v-model="reminders" />
          <FieldLabel for="ds-reminders">Sample reminders</FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Switch id="ds-compact" v-model="compact" size="sm" />
          <FieldLabel for="ds-compact">Small switch</FieldLabel>
        </Field>
        <Field orientation="horizontal" data-disabled>
          <Switch id="ds-disabled" disabled />
          <FieldLabel for="ds-disabled">Disabled</FieldLabel>
        </Field>
      </FieldGroup>
      <div class="flex flex-col items-start gap-base">
        <div class="flex flex-wrap items-center gap-md">
          <ToggleGroup
            type="single"
            variant="outline"
            aria-label="Invoice filter"
            :model-value="filter"
            @update:model-value="
              (value) => {
                if (typeof value === 'string' && value) filter = value
              }
            "
          >
            <ToggleGroupItem
              v-for="status in ['All', 'Draft', 'Paid']"
              :key="status"
              :value="status"
              >{{ status }}</ToggleGroupItem
            >
          </ToggleGroup>
          <Toggle variant="outline" aria-label="Favourite"><Star /></Toggle>
        </div>
        <AppearanceToggle />
        <p class="text-body-sm text-muted-foreground">
          Appearance changes the saved theme across Ledgeruli.
        </p>
      </div>
    </div>
  </section>
  <section aria-labelledby="s-sheets" class="flex flex-col gap-base">
    <h2 id="s-sheets" class="text-heading-md">Sheets and file previews</h2>
    <div class="flex flex-wrap gap-md">
      <Button variant="outline" @click="preview = true">Preview attachment</Button>
      <RecordAttachmentPreviewSheet
        v-model:open="preview"
        :attachment="attachment"
        source-url="/declaration-calendar.webp"
      />
      <Sheet>
        <SheetTrigger as-child><Button variant="outline">Bottom sheet</Button></SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Reminders</SheetTitle>
            <SheetDescription>Changes here only affect the sample switch.</SheetDescription>
          </SheetHeader>
          <Field orientation="horizontal" class="px-lg">
            <Bell /><FieldLabel for="ds-sheet-reminder">Monthly reminders</FieldLabel>
            <Switch id="ds-sheet-reminder" v-model="reminders" />
          </Field>
          <SheetFooter
            ><SheetClose as-child><Button>Done</Button></SheetClose></SheetFooter
          >
        </SheetContent>
      </Sheet>
    </div>
  </section>
  <section aria-labelledby="s-feedback" class="flex flex-col gap-base">
    <h2 id="s-feedback" class="text-heading-md">Badges, alerts and notifications</h2>
    <div class="flex flex-wrap items-center gap-sm">
      <InvoiceStatusBadge
        v-for="status in statuses"
        :key="status"
        :invoice="{ status, dueDate: '2099-12-01' }"
      />
      <InvoiceStatusBadge :invoice="{ status: 'issued', dueDate: '2020-01-01' }" />
      <Badge variant="outline">Filed</Badge>
    </div>
    <Separator />
    <Alert v-if="warning" variant="warning" class="motion-safe:motion-enter">
      <CircleAlert />
      <AlertTitle>Rate unavailable</AlertTitle>
      <AlertDescription class="flex flex-wrap items-center justify-between gap-sm">
        <span>Retry to load a sample rate.</span>
        <RetryButton :pending="retryingRate" @retry="retryRate()" />
      </AlertDescription>
    </Alert>
    <Alert v-else class="motion-safe:motion-enter">
      <Info /><AlertTitle>Rate updated</AlertTitle>
      <AlertDescription class="flex flex-wrap items-center justify-between gap-sm">
        <span>1 USD = 2.704 GEL</span>
        <Button variant="outline" @click="warning = true">Reset</Button>
      </AlertDescription>
    </Alert>
    <ButtonGroup aria-label="Sample notifications">
      <Button variant="outline" @click="showSuccessToast('Sample saved')">Success</Button>
      <Button variant="outline" @click="toast.warning('Review the sample rate')">Warning</Button>
      <Button variant="outline" @click="toast.error('Sample failed')">Error</Button>
    </ButtonGroup>
  </section>
</template>
