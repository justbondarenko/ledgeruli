<script setup lang="ts">
import { computed } from 'vue'
import type { InvoiceDocument } from '#shared/schemas/invoice'
import { formatCurrency } from '#shared/utils/currency'
import { formatDate } from '#shared/utils/dates'

const props = defineProps<{
  invoice: InvoiceDocument
  /** Shown in place of the number while the invoice is still a draft. */
  provisionalNumber?: string | null
}>()

interface Addressable {
  addressLine1: string | null
  addressLine2: string | null
  postalCode: string | null
  city: string | null
  country: string | null
}

function addressLines(entity: Addressable) {
  return [
    entity.addressLine1,
    entity.addressLine2,
    [entity.postalCode, entity.city].filter(Boolean).join(' '),
    entity.country,
  ].filter((line): line is string => Boolean(line))
}

const issuerAddress = computed(() => addressLines(props.invoice.issuer))
const clientAddress = computed(() => addressLines(props.invoice.client))

const money = (amount: string) => formatCurrency(amount, props.invoice.currency)

// A draft has no number yet — Stage 8 hands the editor the one it will get, so
// the preview shows the real thing rather than a blank.
const numberLabel = computed(() => props.invoice.number ?? props.provisionalNumber ?? '—')

// A draft or a void invoice is not a document to act on, so its watermark
// covering the text is the point. A paid one is still a real record someone
// reads, so its stamp sits beside the client block instead of over the figures.
const watermark = computed(() => {
  if (props.invoice.status === 'draft') return 'DRAFT'
  if (props.invoice.status === 'void') return 'VOID'
  return null
})

const isPaid = computed(() => props.invoice.status === 'paid')
</script>

<template>
  <article class="invoice-doc" data-testid="invoice-document">
    <div
      v-if="watermark"
      class="invoice-doc__overlay invoice-doc__overlay--watermark"
      data-testid="invoice-status-overlay"
      aria-hidden="true"
    >
      {{ watermark }}
    </div>

    <header class="invoice-doc__head">
      <div class="invoice-doc__party">
        <p class="invoice-doc__name">{{ invoice.issuer.legalName }}</p>
        <p v-for="line in issuerAddress" :key="line">{{ line }}</p>
        <p>Tax ID: {{ invoice.issuer.taxId }}</p>
        <p v-if="invoice.issuer.phone">{{ invoice.issuer.phone }}</p>
        <p v-if="invoice.issuer.email">{{ invoice.issuer.email }}</p>
      </div>

      <div class="invoice-doc__meta">
        <h1 class="invoice-doc__title">Invoice</h1>
        <p class="invoice-doc__number" data-testid="invoice-number">{{ numberLabel }}</p>
        <p v-if="!invoice.number" class="invoice-doc__provisional">provisional</p>
        <dl class="invoice-doc__dates">
          <dt>Issued</dt>
          <dd>{{ formatDate(invoice.issueDate) }}</dd>
          <dt>Pay until</dt>
          <dd data-testid="document-due-date">{{ formatDate(invoice.dueDate) }}</dd>
        </dl>
      </div>
    </header>

    <section class="invoice-doc__party invoice-doc__client">
      <!-- Top right, clear of the items and the total. -->
      <div v-if="isPaid" class="invoice-doc__stamp" data-testid="invoice-status-overlay">PAID</div>

      <p class="invoice-doc__label">Bill to</p>
      <p class="invoice-doc__name">{{ invoice.client.legalName }}</p>
      <p v-for="line in clientAddress" :key="line">{{ line }}</p>
      <p v-if="invoice.client.taxId">Tax ID: {{ invoice.client.taxId }}</p>
      <p v-if="invoice.client.phone">{{ invoice.client.phone }}</p>
      <p v-if="invoice.client.email">{{ invoice.client.email }}</p>
    </section>

    <table class="invoice-doc__items">
      <thead>
        <tr>
          <th scope="col">Description</th>
          <th scope="col" class="invoice-doc__amount-col">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in invoice.items" :key="item.id" data-testid="invoice-item">
          <td>
            <p class="invoice-doc__item-title">{{ item.title }}</p>
            <p v-if="item.description" class="invoice-doc__item-description">
              {{ item.description }}
            </p>
          </td>
          <td class="invoice-doc__amount-col">{{ money(item.amount) }}</td>
        </tr>
        <tr v-if="invoice.items.length === 0" data-testid="invoice-no-items">
          <td colspan="2" class="invoice-doc__empty">No items yet.</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total</th>
          <td class="invoice-doc__amount-col" data-testid="invoice-total">
            {{ money(invoice.total) }}
          </td>
        </tr>
      </tfoot>
    </table>

    <section class="invoice-doc__payment" data-testid="invoice-payment">
      <p class="invoice-doc__label">Payment details</p>
      <dl>
        <dt>Beneficiary</dt>
        <dd>{{ invoice.bank.beneficiary }}</dd>
        <dt>Bank</dt>
        <dd>{{ invoice.bank.bankName }}</dd>
        <dt>IBAN</dt>
        <dd>{{ invoice.bank.iban }}</dd>
        <dt>SWIFT</dt>
        <dd>{{ invoice.bank.swift }}</dd>
      </dl>
    </section>
  </article>
</template>

<!-- Fixed paper colours and dimensions are shared by the preview and the A4 printout. -->
<style>
.invoice-doc {
  color-scheme: light;
  --doc-ink: #191c1f;
  --doc-soft: #505a63;
  --doc-rule: #e2e2e7;

  position: relative;
  overflow-wrap: anywhere;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  /* A4 minus the 16mm print margins, so screen and paper agree on line breaks. */
  max-width: 178mm;
  padding: 12mm;
  background: #fff;
  color: var(--doc-ink);
  font-family: var(--font-sans);
  font-size: 10.5pt;
  line-height: 1.5;
}

.invoice-doc p,
.invoice-doc dl,
.invoice-doc dd {
  margin: 0;
}

.invoice-doc__head {
  display: flex;
  justify-content: space-between;
  gap: 12mm;
  padding-bottom: 8mm;
  border-bottom: 2px solid var(--doc-ink);
}

.invoice-doc__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 29pt;
  font-weight: 520;
  line-height: 1.1;
  letter-spacing: -1.5pt;
}

.invoice-doc__meta {
  text-align: right;
  white-space: nowrap;
}

.invoice-doc__number {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.invoice-doc__provisional {
  color: var(--doc-soft);
  font-size: 8.5pt;
  text-transform: uppercase;
  letter-spacing: 0.5pt;
}

.invoice-doc__dates {
  display: grid;
  grid-template-columns: auto auto;
  gap: 0 4mm;
  justify-content: end;
  margin-top: 4mm;
}

.invoice-doc__dates dt {
  color: var(--doc-soft);
}

.invoice-doc__dates dd {
  font-variant-numeric: tabular-nums;
}

.invoice-doc__name {
  font-weight: 600;
}

.invoice-doc__label {
  margin-bottom: 1mm;
  color: var(--doc-soft);
  font-size: 8.5pt;
  text-transform: uppercase;
  letter-spacing: 0.6pt;
}

.invoice-doc__client {
  position: relative;
  margin-top: 8mm;
  /* Room for the stamp, so a long client name never runs under it. */
  padding-right: 0;
}

.invoice-doc__client:has(.invoice-doc__stamp) { padding-right: min(40%, 42mm); }

.invoice-doc__items {
  width: 100%;
  margin-top: 10mm;
  border-collapse: collapse;
}

.invoice-doc__items th,
.invoice-doc__items td {
  padding: 2.5mm 0;
  text-align: left;
  vertical-align: top;
}

.invoice-doc__items thead th {
  border-bottom: 1px solid var(--doc-ink);
  color: var(--doc-soft);
  font-size: 8.5pt;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.6pt;
}

.invoice-doc__items tbody tr + tr td {
  border-top: 1px solid var(--doc-rule);
}

.invoice-doc__items .invoice-doc__amount-col {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.invoice-doc__item-title {
  font-weight: 500;
}

.invoice-doc__item-description {
  color: var(--doc-soft);
  font-size: 9.5pt;
}

.invoice-doc__empty {
  color: var(--doc-soft);
  font-style: italic;
}

.invoice-doc__items tfoot th,
.invoice-doc__items tfoot td {
  padding-top: 3.5mm;
  border-top: 2px solid var(--doc-ink);
  font-size: 12pt;
  font-weight: 700;
}

.invoice-doc__payment {
  margin-top: 10mm;
  padding-top: 5mm;
  border-top: 1px solid var(--doc-rule);
}

.invoice-doc__payment dl {
  display: grid;
  grid-template-columns: 28mm 1fr;
  gap: 1mm 4mm;
}

.invoice-doc__payment dt {
  color: var(--doc-soft);
}

.invoice-doc__overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  pointer-events: none;
  font-family: var(--font-heading);
  font-weight: 700;
  /* Browsers drop backgrounds and colour when printing unless told otherwise,
     and a watermark that only exists on screen is worse than none. */
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}

.invoice-doc__overlay--watermark {
  white-space: nowrap;
  transform: translate(-50%, -50%) rotate(-24deg);
  color: rgb(26 26 26 / 9%);
  font-size: 72pt;
  letter-spacing: 6pt;
}

.invoice-doc__stamp {
  position: absolute;
  top: -2mm;
  right: 0;
  transform: rotate(-8deg);
  padding: 2mm 7mm;
  border: 3.5px solid rgb(21 128 61 / 60%);
  border-radius: 9999px;
  color: rgb(21 128 61 / 85%);
  font-family: var(--font-heading);
  font-size: 19pt;
  font-weight: 700;
  letter-spacing: 3pt;
  /* Browsers drop colour when printing unless told otherwise. */
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}

/* Narrower than the paper it is modelled on, the two header columns collide and
   the number and dates fall off the edge. Scoped to `screen`, so the printed
   document keeps its two-column head whatever the window was doing. */
@media screen and (max-width: 560px) {
  .invoice-doc {
    padding: 6mm;
  }

  .invoice-doc__head {
    flex-direction: column-reverse;
    gap: 6mm;
  }

  .invoice-doc__meta {
    text-align: left;
    white-space: normal;
  }

  .invoice-doc__overlay--watermark {
    font-size: clamp(38pt, 14vw, 55pt);
    letter-spacing: .06em;
  }

  .invoice-doc__dates {
    justify-content: start;
  }
}

@media print {
  /*
    The margin is the document's own padding, not the page's. A print dialog
    set to "Margins: None" — which Chrome remembers between prints — ignores an
    @page margin and puts the text on the paper's edge, so the white space has
    to be part of the thing being printed.
  */
  @page {
    size: A4;
    margin: 0;
  }

  .invoice-doc {
    /* 210mm less two 16mm margins leaves the 178mm the screen already uses. */
    width: 210mm;
    max-width: none;
    padding: 16mm;
  }
}
</style>
