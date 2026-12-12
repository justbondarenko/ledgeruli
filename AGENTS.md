# AGENTS.md — Developer & Agent Guide

Context, architecture, domain rules, and invariants for `georgia-ie-ledger`.

> [!IMPORTANT]
> **Maintenance Rule:** Keep this document current. Update `AGENTS.md` whenever adding new domain rules, API endpoints, schema migrations, architectural conventions, or changing existing patterns. Keep edits concise, high-signal, and factual.

> **Version Rule:** On every change, set the version label in `app/components/AppVersion.vue` to the date of the change in `YYYYMMDD` format. Changes made on the same day share the same version. Display the version only in Settings → About.

> [!IMPORTANT]
> **User review before testing.** Implement the requested changes, update the working checklist, present the result for manual review and stop. Wait for the user to confirm the changes look good or explicitly ask for testing. Until then, do not run tests, lint, typecheck, builds, automated browser checks or screenshots. Approval to implement a change or start a stage does not authorize verification. If the user requests revisions, return the revised work for review before testing again. This rule takes precedence over automatic verification steps in plans, checklists and skills. Keep verification pending until authorized and completed.

---

## 1. Product Overview

Personal finance, invoicing, and tax declaration assistant for Georgian Individual Entrepreneurs (IEs) operating under the **Small Business Status (SBS)** (1% flat turnover tax).

### Core Problem & Value
- **Tax Requirement:** Income received in foreign currencies (USD, EUR) must be declared monthly to the Georgian Revenue Service (RS.ge) in Georgian Lari (GEL), converted at the official National Bank of Georgia (NBG) rate on the date payment landed in the account.
- **Filing Window:** Strict monthly window between the **5th and 15th** of the following month (Asia/Tbilisi time, no weekend rollover, mandatory nil returns).
- **Solution:**
  - Automated official NBG rate lookups and historical rate storage.
  - Arbitrary-precision decimal arithmetic (zero floating-point math).
  - Income ledger with receipt/statement uploads (Cloudflare R2).
  - Client management and complete invoice lifecycle (`draft` → `issued` → `paid`/`void`) with frozen audit snapshots and printable PDF generation.
  - Interactive Declaration Assistant with live NBG discrepancy verification and copy-ready fields for the RS.ge portal.
  - Threshold monitoring (`500,000 GEL` calendar-year SBS cap + `100,000 GEL` rolling 12-month VAT watch), annual totals, 12-month turnover chart, and effective FX rate trends (`/analytics`).
  - Telegram declaration reminders with the previous month's GEL turnover and tax.

---

## 2. Technical Stack & Architecture

| Layer | Technology | Key Details |
|---|---|---|
| **Frontend** | Nuxt 4 (Vue 3, TypeScript) | SPA mode (`ssr: false`), auto-imports enabled. |
| **UI & Styling** | Tailwind CSS v4, shadcn-vue (Reka UI) | One Revolut-inspired system with light and dark modes, Lucide icons, CSS motion and shared Reka slot styles. |
| **Typography** | Self-hosted variable Inter (display, body), tabular figures | Consistent across all application views. |
| **Edge Backend** | Nitro on Cloudflare Workers | `nitro.preset: 'cloudflare-module'`, bindings in `event.context.cloudflare.env`. |
| **Database** | Cloudflare D1 (SQLite) | Edge SQLite; local development backed by Miniflare (`.wrangler/state/v3/d1`). |
| **Object Storage** | Cloudflare R2 | `ATTACHMENTS` bucket for PDFs and receipts. |
| **External APIs** | NBG Currency API | `https://nbg.gov.ge/gw/api/ct/monetarypolicy/currencies/en/json/`. |
| **Testing** | Vitest + Playwright | Unit/component tests via `@nuxt/test-utils`; end-to-end tests via Playwright. |

---

## 3. Repository Map

```
georgia-ie-ledger/
├── app/
│   ├── app.vue                 # App shell, document title and font preload
│   ├── assets/css/main.css     # Design tokens, CSS variables, typography
│   ├── components/
│   │   ├── analytics/          # Threshold progress bars, annual totals, 12m chart, FX trends
│   │   ├── client/             # Client management dialogs & components
│   │   ├── invoice/            # Invoice forms, document preview, line items
│   │   ├── ledger/             # Responsive table (desktop) / cards (mobile)
│   │   ├── record/             # Record dialogs, forms, attachment uploader
│   │   └── ui/                 # Vendored shadcn-vue primitives (do not edit manually)
│   ├── composables/            # Navigation (`useNavigation.ts`) and state
│   └── pages/
│       ├── index.vue           # Home, with its filing hero, monthly totals, recent records and 500k YTD threshold
│       ├── analytics.vue       # Threshold trackers (500k SBS + 100k VAT), annual totals, 12m chart & FX trends
│       ├── ledger.vue          # Income records ledger with month filtering
│       ├── declaration-assistant.vue # Interactive RS.ge filing reconciliation
│       ├── declarations.vue    # Declaration filing history
│       ├── invoices/           # List, new, view, edit, print (`[id]/print.vue`)
│       ├── clients/            # Client list and detail pages
│       ├── profile.vue         # Compatibility redirect to Settings
│       ├── help/               # Small business filing walkthroughs
│       └── settings.vue        # Profile, Notifications and About tabs
├── server/
│   ├── api/                    # REST endpoints (Zod validated, typed responses)
│   ├── db/                     # EXCLUSIVE location for D1 SQL queries
│   │   ├── analytics.ts, clients.ts, declarations.ts, filings.ts, invoices.ts, profile.ts, records.ts, reports.ts
│   │   └── index.ts            # Central db re-exports
│   ├── plugins/                # Scheduled Worker events for declaration reminders
│   ├── services/               # NBG rates, declaration assistant, Telegram reminders
│   └── utils/                  # Cloudflare bindings (`requireDb`, `requireAttachmentsBucket`), `api.ts`
├── shared/
│   ├── schemas/                # Zod schemas (record, invoice, client, profile, filing)
│   └── utils/                  # `decimal.ts` (BigInt math), `declaration.ts` (deadline logic), `dates.ts`
├── migrations/                 # D1 schema migrations (0001–0008)
├── docs/                       # Ignored local product docs and design specs
├── plans/                      # Technical development implementation plans (see plans/README.md)
├── tasks/                      # `todo.md` (task lifecycle) and `lessons.md` (learned patterns)
├── tests/                      # `unit/`, `component/`, `e2e/`, and `helpers/d1.ts`
├── example.wrangler.toml       # Generic Workers config for new checkouts
└── wrangler.toml               # Ignored local Workers config
```

### The `docs/` and `plans/` Directories
- **`docs/` (Local Product Documentation):** PRDs, feature descriptions, design systems, and ideation. Follows rules in `docs/README.md` (`YYYY_MM_DD - Name.md`, top `## Summary`).
- **`plans/` (Development Plans):** Technical implementation specs, architecture plans, and step-by-step rollout checklists. Follows rules in `plans/README.md`.

---

## 4. Domain Concepts & Business Rules

### 1. Money & Financial Arithmetic
- **Strict Rule:** **NEVER use JavaScript floating-point (`number`) arithmetic for money, rates, or taxes.**
- Amounts and exchange rates are stored exclusively as decimal `TEXT` strings in SQLite.
- Calculations must use `shared/utils/decimal.ts`:
  - `addDecimals(a, b)`
  - `multiplyDecimals(a, b)`
  - `divideDecimalByInteger(value, divisor, precision = 12)`
  - `decimalsEqual(a, b)`
- **Tax Calculation:** `tax_due = sum(gel_amount) * 0.01` (1% flat turnover tax on Small Business Status).

### 2. Exchange Rates & Records
- On payment date, NBG exchange rate is fetched and stored (`rate`, `rate_valid_from`, `gel_amount = amount * rate`).
- **Immutability:** Exchange rates and `gel_amount` are written once at record creation. They are never recomputed on subsequent reads.
- Currencies supported: `USD` and `EUR`. NBG rates quoted per 10 or 100 units are normalized to single-unit GEL.

### 3. Declaration Schedule (RS.ge)
- Window: **5th through 15th** of the calendar month following the income period (e.g., September income is filed October 5–15).
- Evaluated strictly in `Asia/Tbilisi` calendar time.
- No weekend rollover; strict deadline is the 15th at 23:59:59 Tbilisi time.
- Filings table (`filings`): Presence of period (`YYYY-MM`) denotes filed. Deletion denotes unmarking.
- In the RS.ge return, Autofill starts Field 15 with prior declarations from the same year. Field 20 adds this month’s bank income to the cumulative total. The assistant shows both expected values as checks.
- The assistant can move its entry card into a Document Picture-in-Picture window or a regular pop-up. The window is tied to the active filing step and copies values from its own document.
- Telegram reminders run hourly from noon through 23:00 Tbilisi time on the 5th, 10th, and 14th, and send when the previous month is unfiled. `declaration_reminder_log` stores one row per Tbilisi reminder date, allows one attempt per hour, and stops retries after Telegram confirms a widget or text delivery. See [setup in the README](README.md#telegram-declaration-reminders).
- Settings → Notifications manages one private Telegram connection per Ledgeruli instance via `GET`, `PUT` and `DELETE /api/notifications/telegram`. Credentials live in `telegram_settings` and both scheduled and test sends require a saved connection. Responses contain the `hasBotToken` flag and chat ID. The token is write-only and saving a new token replaces the old one. The chat ID is hidden in the form until revealed or edited. Both inputs are text fields with autocomplete disabled. These endpoints use the full-site Cloudflare Access perimeter, like the rest of the ledger.
- `POST /api/notifications/telegram/test` sends any of the three reminders immediately using the saved connection, with labeled sample totals or the previous month's D1 report. Tests leave filing state and the scheduled reminder log alone. `POST /api/debug/telegram` uses the same test path.
- In production, `/debug`, `GET /api/debug/access` and `POST /api/debug/telegram` require a signed Cloudflare Access application token for Ledgeruli and an email matching `DEBUG_ACCESS_EMAIL`. They only accept production requests on the HTTPS origin configured in `NUXT_LEDGERULI_ORIGIN`. Local `pnpm dev` retains access for tests.
- After any widget delivery failure, both send paths try one formatted message with the same totals and deadline. Worker logs trace payload preparation and each delivery attempt without credentials or message contents.
- The Telegram button opens the reminder month in the Declaration Assistant at the configured `NUXT_LEDGERULI_ORIGIN`. Reminders can be sent without a link when the origin is unset.

### 4. Invoicing Lifecycle
- States: `draft` → `issued` → `paid` (or `void`).
- **Sequential Numbering:** Assigned exclusively at issue time (`INV-YYYY-XXXX`). Draft deletion cannot break numbering.
- **Audit Snapshots:** At issue time, client data, issuer profile, and bank account details are frozen into JSON columns (`client_snapshot`, `bank_snapshot`, `issuer_snapshot`). Updates to client or profile never alter issued invoices.
- **Payment Link:** Marking an invoice as paid creates or links directly to a row in `records`.

---

## 5. Architectural Invariants & Coding Guidelines

1. **Database Access Isolation:**
   - **ZERO SQL outside `server/db/`**. All queries live in `server/db/*.ts` and re-export via `server/db/index.ts`. Handlers in `server/api/` only call DB helper functions.
2. **Schema & Boundary Validation:**
   - Every API request body and query parameter must be validated using Zod (`server/utils/validation.ts` and `shared/schemas/*`).
   - Shared schemas (`shared/schemas/`) are reused between Vue frontend and Nitro backend.
3. **UI & Layout Conventions:**
   - `homeLink` in `useNavigation.ts` defines the Home destination (`/`) for navigation, breadcrumbs and return actions.
   - **No subtitle `<p>` tags directly beneath `<h1>` headers.** Keep titles minimal and uncluttered (`tasks/lessons.md`).
   - **Keep nested corners concentric.** For inset panels, menus and interaction highlights, derive the outer radius from the inner radius plus the inset, including the border. Share the same CSS variables across responsive sizes, hover, focus, selection and animation. Use `--overlay-radius` for the open surface and its animated clip. See `.filing-calendar` in `app/assets/css/workspace.css`.
   - Responsive layouts: Desktop uses tables; mobile uses stacked card lists (`useNavigation.ts` coordinates shared routes).
   - Keep workspace top spacing independent of the side gutters. The root reserves scrollbar space on screen. `ConfigProvider` lets Reka compensate for scroll locks only where the browser lacks stable gutters. Keep sidebar group names as accessible navigation labels.
   - `AppSidebar.vue` owns one selection indicator across both desktop navigation groups. Keep both curved joins attached to the workspace as the selection slides vertically to the pending destination. In dark mode, place the canvas-colored selection behind the labels on a lighter rail. Preserve its current position on rapid navigation and skip travel under reduced motion. Keep `aria-current` on the current route. Avoid separate pending and active row backgrounds.
   - Invoices view (`Document.vue` / print mode) uses a fixed white A4 paper layout.
   - The sidebar footer, mobile More drawer and design system share `AppearanceToggle` for System, Light and Dark. The collapsed sidebar stacks the choices vertically. The preference is saved in `gil-theme` and applies to the document root, including portalled controls. Only the newly selected `AppearanceIcon` in the initiating toggle draws once. Keep initial render, synced changes and reduced motion static.
   - Style vendored controls through their public slots in `app/assets/css/controls.css`, including portalled overlays. Bind overlay motion to Reka's `data-state` and keep the selected item visible through dismissal. The desktop rail and mobile dock share destinations. Mobile secondary navigation uses a bottom sheet.
   - Use the shared `--motion-*` timings in `app/assets/css/main.css`. Guard actions and set `aria-busy` immediately. Use `useDelayedLoading` for the 150 ms indicator delay. Keep one persistent `role="status"` per region outside the busy subtree and hide decorative icons from assistive technology. Preserve readable status text under reduced motion and limit looping effects to `motion-safe`. See `/design-system` for examples.
   - Keep `/design-system` aligned with production by rendering the same components with local sample data. The Timings editor previews shared CSS variables across routes in the current tab until reset or reload. Permanent timing changes belong in `app/assets/css/main.css`.
   - Wrap filtered lists in `FilterResults`. Bind the screen's existing pending flag, put first-load skeletons in the loading slot, and keep filters and pagination outside the busy content. The gallery simulates response times locally.
   - Use `EmptyState` for empty and no-match panels, `RetryPanel` for load errors and `RetryButton` for inline retries. Keep the error visible during retry and pass the existing pending flag. Only the initiating button shows the delayed ring. Preview at `/design-system#s-states`.
   - Use `ActionButton` for async actions, Cancel and Download. Handle `@click` or form submission in the parent and pass `:loading`, `label` and `pending-label` for requests. Choose `action="delete|cancel|send|download"` for shared idle and result icons. Use `icon-only` with an accessible label for compact buttons. Preview at `/design-system#s-buttons`.
   - Increment the initiating button’s `:completed` counter only after an async success. Clearing `loading` also happens on failure. If deletion removes the control, use `showDeleteToast` instead of delaying dismissal or showing two results. Synchronous Cancel and Download play on activation. Use `download-href` for native downloads, which signal handoff to the browser.
   - Use `ActionMenuTrigger` with row-specific pending state for work that outlives a menu. Set `FilterResults`'s `action-pending` during the same action's refresh. Use `DangerTitle` in destructive confirmation dialogs. Preview at `/design-system#s-buttons` and `#s-overlays`.
   - `pageMotion` runs inside the workspace. Keep navigation controls outside the page stack. Use `RouteProgress` when content stays visible and `LoadingSection` for a blank section or the initial Suspense fallback. `PageSkeleton` and `ListSkeleton` are shared with the gallery.
   - Use `MotionRows` with stable keys for individual changes and `v-row-change` for confirmed edits. Give `FilterResults` a `batch-key` derived from filters and pagination so an entire results page changes together. Keep line item keys independent of their position.
   - For tabs and single-select toggle groups use `v-segment` from `@/lib/segment`. The Appearance control has its own indicator. Keep the forms mounted across tab changes. `useMenuMotion` measures portalled surfaces using Reka's public trigger relationship. Reka retains placement and keyboard control.
   - Size action menus to their longest label. The menu surface owns the full inset on all four sides. Keep `select-group` padding at zero so grouped and ungrouped options share the same corner centers. For item-aligned selects, match the text insets of the trigger and options so Reka aligns their edges. Keep the keyboard focus outline distinct from pointer highlighting. Preview `InvoiceStatusFilter` and `LedgerMonthFilter` at `/design-system#s-menus`.
   - Use `CopyButton` with `:copied` from `useCopy` and call `copy(exactValue)` on click. Show a plain check immediately after clipboard success for 800 ms. Skip loaders and animated check drawing. Pass the button’s own window for detached declaration fields. Invoice duplication is a server action.
   - Keep monthly filing details in declarations. Analytics shares `AnalyticsYearSummary` with the design system and fits the optional EUR total in the same row when space permits.
   - Use `BentoGrid` and `BentoGridCard` for responsive dashboard layouts. Set `cols` and `rows` on each card. Columns adapt from four to two to one based on the container width. Keep panel styling in the slotted component. `AnalyticsGrid` defines spans for the page, loading skeleton and design system. On Home, Recent records and the annual limit each span two columns and share a row height.
   - Let `BentoGrid` stagger each card’s first visible fade. Keep the grid wrapper free of entrance animations. Pass `skeleton` on placeholder grids so they appear immediately. Preview with **Replay grid** in the design system.
   - Use `ThresholdProgressCard` for both limits in Analytics and the gallery. Keep the blue, amber and red status gradients. Group the title with the period, emphasize the amount used and show the actual percentage inside the track. Home uses the compact variant with a separate percentage.
   - Use `ChartTransition` for chart entrances and series changes. Grow fills from the plot baseline and move markers by their individual offsets using `--motion-chart-enter-duration`. Keep axes fixed and pointer and focus tracking outside the transition key. In Monthly income, the same selection drives the column highlight, curved join and detail panel for pointer, keyboard and touch.
   - Use `RateFeedback` for exchange-rate previews. Pass the existing rate, converted amount and lookup state. Use `FieldFeedback` for validation messages, link it with `aria-describedby` and use `wrap` for messages likely to need two lines in narrow fields.
   - Use `AttachmentDropzone` for dropped and browsed files. It emits files to the host. New records queue them until Save record, existing records upload immediately, and the design system displays filenames locally.
   - `MoneyValue` is static by default. Keep numbers in tables, lists, mobile rows and invoice documents static. Opt into NumberFlow with `motion="enter"` for banners and summary totals or `motion="live"` for changing calculations. Use `AnimatedNumber` for equivalent non-currency figures. Keep inputs, identifiers, calculations and copy sources unchanged. Preview at `/design-system#s-numbers`.
   - Use `StatusIcon` for animated feedback. Choose `button` for a pending action, `form` for a field lookup, `data` for a waiting region without a useful placeholder, `danger` for destructive confirmations and `success` for one confirmed result. Use one loader per operation. For generic success notifications use `showSuccessToast` from `@/lib/statusToast`. Keep Lucide for static actions. Iconify source notices live in `public/status-icon-licenses.txt`.
   - `FinancialHero.vue` scopes the animated mesh to the banners on Home, Filed declarations and Declaration Assistant. Home also uses a warm mesh for the annual SBS threshold at 80% or higher. Home uses the calendar artwork and the two declaration screens use the calculator. The workspace uses the solid canvas colour in both appearances.
   - Home and the toolbar date popover share `useFilingCalendar`. The Home hero prioritizes an overdue previous return. Render its countdown as plain text and keep animated amounts. Record actions live with Recent records. The popover groups filing dates by return, flags overdue returns separately and shows the current Tbilisi tax period when it differs from the upcoming return.
4. **Cloudflare Bindings:**
   - Copy `example.wrangler.toml` to `wrangler.toml`. Keep deployment settings in the ignored local file.
   - Access bindings through `requireDb(event)` and `requireAttachmentsBucket(event)` in `server/utils/bindings.ts`.
   - Never hardcode environment credentials.

---

## 6. Common Commands & Workflows

### Installation & Development
```bash
pnpm install
pnpm dev                       # Runs local Nuxt app on http://localhost:3000
```

### Local Database (D1 via Miniflare)
```bash
# Apply migrations locally
pnpm exec wrangler d1 migrations apply DB --local

# Ad-hoc local SQLite query
pnpm exec wrangler d1 execute DB --local --command "SELECT * FROM records LIMIT 5;"

# Reset local SQLite database state
rm -rf .wrangler/state/v3/d1
```

### Code Quality & Testing
```bash
pnpm lint                      # ESLint check
pnpm lint:fix                  # Auto-fix lint issues
pnpm format                    # Prettier formatting
pnpm typecheck                 # Nuxt TypeScript validation
pnpm test                      # Vitest: unit & component tests
pnpm test:e2e                  # Playwright: end-to-end tests
```

### Build & Deployment
```bash
pnpm build                     # Production build for Cloudflare Workers
pnpm deploy                    # Apply production D1 migrations, then deploy the Worker
```
