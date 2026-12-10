import { createSharedComposable, useIntervalFn, useNow } from '@vueuse/core'
import { MIN_PERIOD } from '#shared/utils/dates'
import { declarationStatus, nextDeclaration, tbilisiToday } from '#shared/utils/declaration'

export const useFilingCalendar = createSharedComposable(() => {
  const clock = useNow({ scheduler: (update) => useIntervalFn(update, 30_000) })
  const today = computed(() => tbilisiToday(clock.value))
  const month = computed(() => today.value.slice(0, 7))
  const reportMonth = computed(() => (month.value < MIN_PERIOD ? MIN_PERIOD : month.value))
  const filings = useFetch('/api/filings', { key: 'filings', dedupe: 'defer', watch: [today] })
  const periods = computed(() => filings.data.value?.map(({ period }) => period))
  const active = computed(() =>
    periods.value ? declarationStatus(clock.value, periods.value) : null,
  )
  const upcoming = computed(() => nextDeclaration(today.value, periods.value))
  const returnToFile = computed(() =>
    active.value?.severity === 'overdue' ? active.value : upcoming.value,
  )
  return { today, month, reportMonth, filings, active, upcoming, returnToFile }
})
