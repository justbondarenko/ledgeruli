<script setup lang="ts">
import {
  ArrowLeft,
  CalendarClock,
  CircleAlert,
  ExternalLink,
  Landmark,
  ListChecks,
  ReceiptText,
} from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'

useHead({ title: 'How to submit a monthly small business declaration' })

const fields = [
  {
    field: '15',
    value:
      'Autofill carries forward earlier declarations from this year. After entering Field 20, check that Field 15 includes this month’s income.',
    important: true,
  },
  { field: '16', value: 'Auto-filled at 1%.' },
  { field: '17', value: 'Auto-filled from fields 18–21.' },
  { field: '18', value: 'Cash register income. Enter 0 if you did not receive cash.' },
  { field: '19', value: 'POS terminal income. Enter 0 if you did not use a POS terminal.' },
  {
    field: '20',
    value: 'Income received by bank transfer. This is usually the only non-zero field.',
    important: true,
  },
  { field: '21', value: 'Other forms of income, such as Payoneer, PayPal, Wise, or crypto.' },
  { field: '22–24', value: 'Leave empty. These fields are for the accrual method.' },
  { field: '25', value: 'Exempt income. Normally 0.' },
  { field: '26', value: 'Auto-filled tax: 1% of field 17.' },
]

const sources = [
  { label: 'rs.ge — Video Instructions', href: 'https://www.rs.ge/VideoInstructions-en' },
  {
    label: 'JUST Advisors — Updated small business declaration (2025)',
    href: 'https://en.justadvisors.ge/blog/finance/deklaration_pe_2025',
  },
  {
    label: 'Kreston Georgia — New monthly declaration form',
    href: 'https://kreston.ge/finansuri-blogi/blogi/%E1%83%9B%E1%83%AA%E1%83%98%E1%83%A0%E1%83%94-%E1%83%91%E1%83%98%E1%83%96%E1%83%9C%E1%83%94%E1%83%A1%E1%83%98%E1%83%A1-%E1%83%A7%E1%83%9D%E1%83%95%E1%83%94%E1%83%9A%E1%83%97%E1%83%95%E1%83%98%E1%83%A3/',
  },
  {
    label: 'Legalese Georgia — Filing as an IE',
    href: 'https://legalese.ge/blog/tax-declaration-individual-entrepreneur-georgia/',
  },
  {
    label: 'Gegidze — rs.ge cabinet tour',
    href: 'https://www.gegidze.com/post/rs-ge-personal-cabinet-tour-every-tab-and-menu-explained',
  },
  {
    label: 'FinBelarus — Declaration and payment walkthrough',
    href: 'https://finbelarus.org/nalogovaya-deklaratsiya-ip-v-gruzii/',
  },
  { label: 'FileTax.ge — 1% tax guide', href: 'https://filetax.ge/en/blog/1-percent-tax-georgia' },
  {
    label: 'IP Georgia FAQ',
    href: 'https://manageripgeorgia.atlassian.net/wiki/spaces/FAQ/pages/15269889',
  },
]
</script>

<template>
  <article
    class="help-article flex w-full max-w-[850px] flex-col gap-lg"
    data-testid="help-article"
  >
    <PageHeader title="How to submit a monthly small business declaration">
      <template #eyebrow>
        <NuxtLink
          to="/help"
          class="flex min-h-11 w-fit items-center gap-sm rounded-sm text-body-sm font-medium tracking-normal normal-case underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          <ArrowLeft class="size-4" aria-hidden="true" />
          Back to Help
        </NuxtLink>
      </template>
    </PageHeader>

    <Alert data-testid="declaration-deadline">
      <CalendarClock class="size-4" />
      <AlertTitle>File and pay by the 15th of the following month</AlertTitle>
      <AlertDescription>
        For example, September’s declaration and payment are due by 15 October. File even when
        turnover is zero while your IE is active.
      </AlertDescription>
    </Alert>

    <section id="prepare" class="flex scroll-mt-xl flex-col gap-base">
      <div class="flex items-center gap-sm">
        <ListChecks class="size-5 text-muted-foreground" aria-hidden="true" />
        <h2 class="font-heading text-xl font-semibold">Before you start</h2>
      </div>
      <ol class="ml-lg list-decimal space-y-sm pl-sm marker:font-semibold">
        <li>List every business payment received during the month and the date it arrived.</li>
        <li>
          Convert each payment to GEL using the NBG exchange rate on its receipt date. Use the
          <a
            class="font-medium underline underline-offset-4"
            href="https://nbg.gov.ge/en/monetary-policy/currency"
            target="_blank"
            rel="noreferrer"
            >NBG currency archive<span class="sr-only"> (opens in a new tab)</span></a
          >.
        </li>
        <li>Exclude non-business money such as loans, personal transfers, and refunds.</li>
      </ol>
    </section>

    <Separator />

    <section id="file" class="flex scroll-mt-xl flex-col gap-base">
      <div class="flex items-center gap-sm">
        <ReceiptText class="size-5 text-muted-foreground" aria-hidden="true" />
        <h2 class="font-heading text-xl font-semibold">File the declaration</h2>
      </div>
      <ol class="ml-lg list-decimal space-y-sm pl-sm marker:font-semibold">
        <li>
          Log in to
          <a
            class="font-medium underline underline-offset-4"
            href="https://eservices.rs.ge"
            target="_blank"
            rel="noreferrer"
            >eservices.rs.ge<span class="sr-only"> (opens in a new tab)</span></a
          >
          with your TIN, password, and SMS code. You can switch to English in the bottom-left
          corner.
        </li>
        <li>Select the white squares icon in the top menu, then <strong>Declarations</strong>.</li>
        <li>
          In the left menu, choose
          <strong>Monthly → Small Business Income Declaration → New return</strong>. The wording can
          vary by translation.
        </li>
        <li>
          Select the reporting month you are declaring, not the month in which you are filing.
        </li>
        <li>Tick <strong>Autofill</strong> and check the starting amount in Field 15.</li>
        <li>Enter the amounts using the table below, then check the updated total in Field 15.</li>
        <li>
          Select <strong>Next → Send</strong>. The amount due appears under Basic information.
        </li>
      </ol>

      <div class="overflow-hidden rounded-xl border border-border">
        <table class="w-full border-collapse text-left text-body-sm">
          <thead class="bg-muted/70">
            <tr>
              <th scope="col" class="w-20 px-base py-md font-semibold">Field</th>
              <th scope="col" class="px-base py-md font-semibold">What to enter or check</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="row in fields"
              :key="row.field"
              :class="row.important ? 'bg-muted/40 font-medium' : ''"
            >
              <th scope="row" class="px-base py-md align-top font-mono font-semibold">
                {{ row.field }}
              </th>
              <td class="px-base py-md text-muted-foreground">{{ row.value }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="text-body-sm text-muted-foreground">
        If income came through only one method, fill that field and enter 0 in the others.
      </p>

      <div class="rounded-xl border border-border bg-muted/50 p-base">
        <p class="mb-xs font-semibold">Example</p>
        <p class="text-body-sm text-muted-foreground">
          If you already declared GEL 4,000 this year, Autofill starts Field 15 at GEL 4,000. Enter
          this month’s GEL 5,400 in Field 20 and Field 15 updates to GEL 9,400. With the other
          payment fields at zero, Field 26 shows GEL 54.
        </p>
      </div>
    </section>

    <Separator />

    <section id="pay" class="flex scroll-mt-xl flex-col gap-base">
      <div class="flex items-center gap-sm">
        <Landmark class="size-5 text-muted-foreground" aria-hidden="true" />
        <h2 class="font-heading text-xl font-semibold">Pay the tax</h2>
      </div>

      <div class="grid gap-md md:grid-cols-2">
        <div class="rounded-xl border border-border bg-card p-base">
          <h3 class="mb-sm font-heading font-semibold">Option A: rs.ge cabinet</h3>
          <p class="text-body-sm text-muted-foreground">
            Open
            <a
              class="font-medium text-foreground underline underline-offset-4"
              href="https://eservices.rs.ge/Accounting.aspx"
              target="_blank"
              rel="noreferrer"
              >Accounting<span class="sr-only"> (opens in a new tab)</span></a
            >, select <strong>Pay</strong>, then continue to Epay.ge. Cards from most banks are
            accepted.
          </p>
        </div>

        <div class="rounded-xl border border-border bg-card p-base">
          <h3 class="mb-sm font-heading font-semibold">Option B: TBC online banking</h3>
          <p class="mb-sm text-body-sm text-muted-foreground">
            Go to <strong>Transfers → To treasury → New tax payment → For other</strong>.
          </p>
          <dl class="grid gap-sm text-body-sm">
            <div>
              <dt class="font-medium">Payer</dt>
              <dd class="text-muted-foreground">
                “Individual Entrepreneur” plus your name in Latin letters exactly as registered
              </dd>
            </div>
            <div>
              <dt class="font-medium">Identification number</dt>
              <dd class="text-muted-foreground">Your number from the IE registration</dd>
            </div>
            <div>
              <dt class="font-medium">Treasury code</dt>
              <dd class="font-mono text-muted-foreground">101001000</dd>
            </div>
          </dl>
        </div>
      </div>

      <Alert variant="destructive">
        <CircleAlert class="size-4" />
        <AlertTitle>Confirm the treasury code with your legal adviser</AlertTitle>
        <AlertDescription
          >An incorrect code can cause the payment to be treated as unpaid.</AlertDescription
        >
      </Alert>

      <p>
        Check your
        <a
          class="font-medium underline underline-offset-4"
          href="https://eservices.rs.ge/Accounting.aspx"
          target="_blank"
          rel="noreferrer"
          >rs.ge accounting page<span class="sr-only"> (opens in a new tab)</span></a
        >
        the next day. “Current tax debt” should show GEL 0.
      </p>
    </section>

    <Separator />

    <section id="problems" class="flex scroll-mt-xl flex-col gap-base">
      <h2 class="font-heading text-xl font-semibold">If something goes wrong</h2>
      <div class="divide-y divide-border rounded-xl border border-border bg-card">
        <div class="p-base">
          <h3 class="font-semibold">There is a mistake in the declaration</h3>
          <p class="mt-xs text-body-sm text-muted-foreground">
            Submit a new declaration for the same reporting period. Do not edit the old one.
          </p>
        </div>
        <div class="p-base">
          <h3 class="font-semibold">The Small Business form is missing</h3>
          <p class="mt-xs text-body-sm text-muted-foreground">
            It may appear only from the first day of the month after your status registration. Ask
            your advisers to confirm that the status is active.
          </p>
        </div>
        <div class="p-base">
          <h3 class="font-semibold">You need a visual walkthrough</h3>
          <p class="mt-xs text-body-sm text-muted-foreground">
            Watch the official
            <a
              class="font-medium text-foreground underline underline-offset-4"
              href="https://www.youtube.com/watch?v=MtJD_f7ikdw"
              target="_blank"
              rel="noreferrer"
              >monthly return video<span class="sr-only"> (opens in a new tab)</span></a
            >
            for the form used from December 2024. The “until December 1, 2024” video shows the old
            form.
          </p>
        </div>
      </div>
    </section>

    <Separator />

    <section id="sources" class="flex scroll-mt-xl flex-col gap-base">
      <div>
        <h2 class="font-heading text-xl font-semibold">Sources</h2>
        <p class="mt-xs text-body-sm text-muted-foreground">
          External guidance used to compile this article.
        </p>
      </div>
      <ul class="grid gap-sm">
        <li v-for="source in sources" :key="source.href">
          <a
            :href="source.href"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-start gap-xs text-body-sm font-medium underline underline-offset-4"
          >
            {{ source.label }}
            <ExternalLink class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span class="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      </ul>
    </section>
  </article>
</template>
