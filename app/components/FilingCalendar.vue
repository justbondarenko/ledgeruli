<script setup lang="ts">
import { CalendarDays, ChevronDown } from '@lucide/vue'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatCalendarDate, formatPeriod } from '#shared/utils/dates'

const { today, month, active, upcoming, filings } = useFilingCalendar()
const { error, refresh, status } = filings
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
      <h2 id="filing-calendar-title" class="text-heading-sm">Tax calendar</h2>
      <dl class="grid gap-md">
        <div>
          <dt class="text-label-md text-muted-foreground">Current tax period</dt>
          <dd class="font-medium">{{ formatPeriod(month) }}</dd>
        </div>
        <div class="border-t border-border pt-md">
          <dt class="text-label-md text-muted-foreground">Next filing deadline</dt>
          <dd>
            <time :datetime="upcoming.deadline" class="text-heading-md">{{
              formatCalendarDate(upcoming.deadline)
            }}</time>
            <p class="mt-xs text-body-sm">{{ formatPeriod(upcoming.period) }} return</p>
            <p class="text-label-md text-muted-foreground">
              {{
                today < upcoming.opens
                  ? `Opens ${formatCalendarDate(upcoming.opens)}`
                  : 'Filing window open'
              }}
              · Tbilisi time
            </p>
          </dd>
        </div>
      </dl>
      <p
        v-if="active?.severity === 'overdue'"
        class="border-t border-border pt-md text-body-sm text-destructive"
      >
        {{ formatPeriod(active.period) }} is overdue. It was due
        {{ formatCalendarDate(active.deadline) }}.
      </p>
      <p v-if="error" class="flex flex-wrap items-center gap-sm text-body-sm text-muted-foreground motion-safe:motion-enter">
        <span role="alert">Filing status unavailable.</span>
        <RetryButton inline :pending="status === 'pending'" @retry="refresh()" />
      </p>
    </PopoverContent>
  </Popover>
</template>
