<script setup lang="ts">
import { CalendarClock, ChevronRight, ReceiptText } from '@lucide/vue'

useHead({ title: 'Help' })
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <PageHeader title="Help" />

    <section
      aria-labelledby="declarations-heading"
      class="flex w-full max-w-[42rem] flex-col gap-sm"
    >
      <h2 id="declarations-heading" class="font-heading text-heading-sm">Declarations</h2>

      <NuxtLink
        to="/help/monthly-small-business-declaration"
        class="group relative flex items-center gap-md rounded-lg border border-border bg-card p-base text-card-foreground transition-colors hover:border-input hover:bg-muted"
        aria-labelledby="declaration-guide-title"
        aria-describedby="declaration-guide-summary declaration-guide-deadline"
        data-testid="monthly-declaration-article"
      >
        <span
          class="hidden size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground sm:inline-flex"
          aria-hidden="true"
        >
          <ReceiptText class="size-4" />
        </span>

        <div class="min-w-0 flex-1">
          <h3
            id="declaration-guide-title"
            class="pe-6 font-heading text-lg/6 font-medium tracking-tight sm:pe-0"
          >
            How to submit a monthly declaration
          </h3>
          <p id="declaration-guide-summary" class="mt-xs text-body-sm text-muted-foreground">
            Prepare your figures, complete the small business return on rs.ge, and pay the tax.
          </p>
          <p
            id="declaration-guide-deadline"
            class="mt-sm flex items-start gap-1.5 text-label-md leading-snug text-muted-foreground"
          >
            <CalendarClock class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            File and pay by the 15th of the following month
          </p>
        </div>

        <ChevronRight
          class="absolute end-4 top-5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:static"
          aria-hidden="true"
        />
      </NuxtLink>
    </section>
  </div>
</template>
