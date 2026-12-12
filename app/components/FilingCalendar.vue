<script setup lang="ts">
import { CalendarDays, ChevronDown, CircleAlert } from '@lucide/vue'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatCalendarDate, formatPeriod } from '#shared/utils/dates'

const { today, month, active, upcoming, filings } = useFilingCalendar()
const { error, refresh, status } = filings
const refreshing = useDelayedLoading(() => status.value === 'pending' && !error.value)
</script>

<template>
  <Popover @update:open="(open) => open && refresh({ dedupe: 'defer' })">
    <PopoverTrigger as-child>
      <button
        type="button"
        class="workspace-date"
        :aria-label="`Tax calendar, ${formatCalendarDate(today)} in Tbilisi`"
      >
        <CalendarDays :size="15" aria-hidden="true" />
        <time :datetime="today">{{ formatCalendarDate(today) }}</time>
        <ChevronDown :size="13" aria-hidden="true" />
      </button>
    </PopoverTrigger>
    <PopoverContent
      align="end"
      :side-offset="6"
      :collision-padding="12"
      aria-labelledby="filing-calendar-title"
      class="filing-calendar"
    >
      <div class="flex flex-wrap items-center justify-between gap-sm">
        <h2 id="filing-calendar-title" class="text-heading-sm">Tax calendar</h2>
        <span class="inline-flex items-center text-label-md text-muted-foreground">
          <span role="status" class="inline-flex">
            <template v-if="refreshing">
              <StatusIcon kind="data" class="mr-sm size-4" /><span class="sr-only">Updating…</span>
            </template>
          </span>
          Tbilisi time
        </span>
      </div>
      <div
        v-if="active?.severity === 'overdue'"
        class="filing-calendar-panel flex items-start gap-sm bg-destructive/10 p-md text-body-sm text-destructive"
      >
        <CircleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div>
          <p class="font-semibold">{{ formatPeriod(active.period) }} is overdue</p>
          <p>Was due <time :datetime="active.deadline">{{ formatCalendarDate(active.deadline) }}</time></p>
        </div>
      </div>
      <section class="filing-calendar-panel grid gap-md bg-muted p-base">
        <h3 class="text-body-md font-semibold">
          <time :datetime="upcoming.period">{{ formatPeriod(upcoming.period) }}</time> return
        </h3>
        <dl class="grid gap-sm text-body-sm tabular-nums">
          <div v-if="today < upcoming.opens" class="flex flex-wrap justify-between gap-sm">
            <dt class="text-muted-foreground">Filing opens</dt>
            <dd><time :datetime="upcoming.opens">{{ formatCalendarDate(upcoming.opens) }}</time></dd>
          </div>
          <div v-else class="flex flex-wrap justify-between gap-sm">
            <dt class="text-muted-foreground">Filing status</dt>
            <dd class="font-medium">Open now</dd>
          </div>
          <div class="flex flex-wrap items-baseline justify-between gap-sm border-t border-border pt-sm">
            <dt class="font-medium">Submit by</dt>
            <dd class="text-heading-sm">
              <time :datetime="upcoming.deadline">{{ formatCalendarDate(upcoming.deadline) }}</time>
            </dd>
          </div>
        </dl>
      </section>
      <dl v-if="month !== upcoming.period" class="flex flex-wrap justify-between gap-sm text-body-sm">
        <dt class="text-muted-foreground">Current tax period</dt>
        <dd class="font-medium"><time :datetime="month">{{ formatPeriod(month) }}</time></dd>
      </dl>
      <p v-if="error" class="flex flex-wrap items-center gap-sm text-body-sm text-muted-foreground motion-safe:motion-enter">
        <span role="alert">Filing status unavailable.</span>
        <RetryButton inline :pending="status === 'pending'" @retry="refresh()" />
      </p>
    </PopoverContent>
  </Popover>
</template>
