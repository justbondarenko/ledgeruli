## Summary

# Ledgeruli motion and loading plan

**S0 gallery ready for user review · Verification paused · S1 pending**

This is the working checklist for the 12 December 2026 audit of `ui-polish` at `a0fa8c4`. Start with shared motion patterns, then make loading states reliable before adding visual refinements. The local design reference is `docs/DESIGN.md`.

The audit covered source review and selected Chromium flows at 1366 × 850 and an emulated 390 × 844. API delays, errors, amounts and attachment changes came from intercepted test responses. No live records were changed. Physical devices, production traffic and the full theme matrix remain unverified.

## Progress

Update this table and the numbered checkboxes together. An unchecked item starts as `pending`. Mark the active item `in_progress`, check it when complete, and record a reason for any cancellation. Mark a stage `completed` only after verification. Record the date, results and any outstanding gaps in the last column. Review each stage before starting the next.

| Stage | Component | Priority | Effort estimate | Status | Verification notes |
| --- | --- | --- | --- | --- | --- |
| [S0](#s0) | Shared motion and loading patterns | Foundation | Medium | in_progress | Gallery implemented. Awaiting user sign-off before further verification. |
| [S1](#s1) | Filters, search and pagination | High | Medium | pending | — |
| [S2](#s2) | Forms, live calculations and validation | High | Medium | pending | — |
| [S3](#s3) | Empty, error and retry states | High | Medium | pending | — |
| [S4](#s4) | Buttons, loaders and action feedback | High | Medium | pending | — |
| [S5](#s5) | Page transitions and navigation progress | High | Medium–large | pending | — |
| [S6](#s6) | Skeletons and first-load layout | High | Large | pending | — |
| [S7](#s7) | Attachments, uploads and previews | High | Medium | pending | — |
| [S8](#s8) | Declaration Assistant steps | High | Medium | pending | — |
| [S9](#s9) | Lists, tables, cards and editable rows | Medium | Large | pending | — |
| [S10](#s10) | Modals, drawers and nested overlays | Medium | Medium | pending | — |
| [S11](#s11) | Tabs, segmented controls and navigation | Medium | Medium | pending | — |
| [S12](#s12) | Copy buttons, alerts and notifications | Medium | Small | pending | — |
| [S13](#s13) | Analytics, totals and hero artwork | Lower | Medium | pending | — |

## Motion baseline

The app already has panel and drawer motion, a sliding appearance indicator, sidebar transitions, button press feedback, animated hero artwork, skeletons and chart transitions. Preserve these where they work. Use the following starting values for visual review.

| Interaction | Proposed timing |
| --- | --- |
| Press feedback | 80–120 ms |
| Hover and focus | 120–160 ms |
| Icon swap or loader delay | 150 ms |
| Inline feedback | 160–180 ms |
| Section reveal | 180–220 ms |
| Page entrance | 200–240 ms |
| List movement | 200–260 ms |
| Panel entrance / exit | 300 / 180 ms |
| Rail and appearance | 320 ms |
| Chart updates | 300–400 ms |
| Skeleton cycle | 1,600 ms |

## Stage checklists

Paths are relative to the project root. Line numbers refer to the audit revision. Present each stage or revision for user review and stop before verification. Only after user sign-off or an explicit testing request, run the authorized checks. The planned checks are `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and the focused Playwright command listed below. Record the results above. Proposed commits are for future review.

<a id="s0"></a>

### Stage 0 — Shared motion and loading patterns

**Goal** — Set consistent defaults for page, control and overlay transitions.

Use the existing Vue, CSS and Reka conventions to align motion across the app. Keep the existing modal, drawer, sidebar, appearance and hero effects as the baseline.

**Files** — `app/assets/css/main.css`, `app/assets/css/controls.css`, `app/assets/css/workspace.css`, `app/pages/design-system.vue`, `app/composables/useDelayedLoading.ts`, `tests/e2e/design-system.spec.ts`, `AGENTS.md`

- [x] S0.1 Group existing durations and easing into shared CSS variables. Keep the Reka slot and data-state selectors.
- [x] S0.2 Add examples for instant, delayed, failed and retried requests to the design-system page.
- [x] S0.3 Document how to announce progress once per region and handle reduced motion.
- [x] S0.4 **Verify** — Confirm that controls show immediate feedback, delayed loaders skip fast responses, and reduced motion leaves readable status text without movement.
- [x] S0.5 Share the same motion controls between the gallery and app, including portalled menus. Add live timing previews, reset and CSS export.
- [x] S0.6 Make the gallery navigable and cover dropdowns, menus, switches, fields, overlays and feedback.
- [x] S0.7 Exercise the app’s actual lists, filtering, pagination, dialogs, financial cards and charts with local sample data.
- [ ] S0.8 Await user sign-off before further verification of gallery interactions, cross-route consistency, reduced motion and responsive layouts.
- [x] S0.9 Show the shared Ledger month and year selector directly in Dropdowns and menus, starting at All years. Keep the separate sample list filter interactive.

`pnpm test:e2e tests/e2e/design-system.spec.ts tests/e2e/shell.spec.ts tests/e2e/settings.spec.ts`

**Verification on 12 December 2026** — The simulated 50 ms request finished without a loader. The delayed request showed no indicator at 149 ms and displayed one at 150 ms. Retry retained keyboard focus and ignored repeated activation. Chromium showed a 100 ms button press at 1366 × 850 in light mode. At 390 × 844 in dark mode with reduced motion, presses changed opacity, the loader and skeleton stayed still, and status text remained visible. Screen reader audio and physical devices were not tested. The production build ran in an isolated copy with the same dependencies to preserve the running dev server.

**Open verification issue** — `pnpm typecheck` reports TS2345 at `app/components/ui/native-select/NativeSelect.vue:37`. The same failure occurs on an untouched export of `95838df` with Vue runtime types from 3.5.43 and 3.5.47. Nuxt also warns about Node 25.8.2. Dependency alignment remains separate from S0. No vendored files changed.

**Proposed commit**

```text
Define shared motion timings

Set consistent defaults for page, control and overlay transitions.
```

<a id="s1"></a>

### Stage 1 — Filters, search and pagination

**Goal** — Prevent late responses from replacing the selected period.

**Browser finding.** After a quick switch from 2026 to 2027, the Ledger showed 2027 results, then replaced them with 2026 rows while the selector and URL still said 2027. The first request took 1,500 ms and the second 150 ms. In Clients, searching replaced a populated table with six placeholder bars while the old pagination remained visible.

**Files** — `app/pages/ledger.vue:67–89,160–167`, `app/pages/clients/index.vue:43–65,142–148`, `app/pages/invoices/index.vue:53–84,159–165`, `app/components/SearchInput.vue`, `app/components/DataPagination.vue`.

- [ ] S1.1 Cancel or ignore outdated requests, including their errors and loading flags. Update rows, totals and pagination together.
- [ ] S1.2 Show local search and filter progress. Preserve focus, layout and the 250 ms search debounce.
- [ ] S1.3 Preserve results on same-query refresh. Hide or explicitly label prior totals during a period change.
- [ ] S1.4 **Verify** — Confirm that rapid changes, including changes from page two, always finish with matching labels, rows and totals, even if an older request fails last. Clearing search should feel immediate. Keep the existing 250 ms search debounce.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/analytics.spec.ts`

**Proposed commit**

```text
Keep filters and results in sync

Prevent late responses from replacing the selected period.
```

<a id="s2"></a>

### Stage 2 — Forms, live calculations and validation

**Goal** — Keep conversions accurate while amounts or currencies change.

**Browser finding.** Switching a 100 USD record to EUR left “Converted 270 GEL” visible next to “Fetching…” until the new rate arrived and the figure changed to 310 GEL. The save button was disabled. The stale preview was the problem observed.

**Code finding** [inferred] The invoice payment dialog clears the old rate, but its fallback message also says it is fetching when the rate has loaded and the amount is blank or invalid. Field errors generally insert content immediately and can move a modal footer.

**Files** — `app/components/record/Form.vue:69–121,373–391`, `app/components/invoice/PayDialog.vue:52–88,171–197`, `app/components/client/ClientDialog.vue`, `app/components/profile/BankAccountDialog.vue`, `app/pages/settings.vue`.

- [ ] S2.1 Clear stale conversions on currency or date changes and reserve space for each pending or final amount.
- [ ] S2.2 Distinguish blank input, invalid amount, fetching, unavailable rate and successful conversion in both payment forms.
- [ ] S2.3 Fade validation messages into place, keep the first invalid field visible and stabilize modal footers across client, profile, bank and invoice forms.
- [ ] S2.4 **Verify** — Confirm that changing currency twice, changing date, clearing the amount, and retrying an unavailable rate never show a previous conversion or a perpetual loader. Exact monetary values should appear in one update.

`pnpm test:e2e tests/e2e/entry.spec.ts tests/e2e/invoice-payment.spec.ts tests/e2e/profile.spec.ts tests/e2e/clients.spec.ts`

**Proposed commit**

```text
Clarify rate lookup and form feedback

Keep conversions accurate while amounts or currencies change.
```

<a id="s3"></a>

### Stage 3 — Empty, error and retry states

**Goal** — Make failed requests recoverable without losing user input.

**Browser finding.** Simulated HTTP 403 responses produced “No records found” in Ledger and “No invoices yet” in Invoices. Both screens offered a creation action. Users could reasonably conclude that existing data was gone.

**Code finding** [inferred] Clients also defaults to an empty list. A failed prerequisite request can look like missing setup in New invoice. Detail pages can turn an unavailable client or invoice into a 404. Analytics and Filed declarations already have useful retry panels.

**Files** — `app/components/EmptyState.vue`, `app/pages/ledger.vue:67–81`, `app/pages/clients/index.vue`, `app/pages/invoices/index.vue`, `app/pages/invoices/new.vue`, `app/pages/clients/[id].vue`, `app/pages/invoices/[id]/index.vue`, `app/pages/index.vue`.

- [ ] S3.1 Separate initial loading, background refresh, empty data, no matches and failure in each list.
- [ ] S3.2 Offer retry for initial errors and a local warning on refresh failure. Preserve filters, drafts and valid same-query data where safe.
- [ ] S3.3 Handle failed invoice setup requests, missing Home metrics and detail errors explicitly. Reserve 404 for confirmed missing resources.
- [ ] S3.4 **Verify** — Confirm that a successful empty response, filtered zero results, denied access, offline error and recovery all give distinct and appropriate feedback. No creation prompt should appear solely because a request failed.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/invoices.spec.ts tests/e2e/clients.spec.ts tests/e2e/client-detail.spec.ts`

**Proposed commit**

```text
Separate request failures from empty results

Make failed requests recoverable without losing user input.
```

<a id="s4"></a>

### Stage 4 — Buttons, loaders and action feedback

**Goal** — Prevent repeated submissions and make action outcomes clear.

**Code finding** [inferred] Record saves, invoice issue, pay and void actions, and Telegram tests already have pending labels. Attachment actions and filing submission have spinners. Client and bank deletion, draft deletion and undo payment lack an equivalent in-flight guard and visible pending state. Home's Mark as filed disables silently and has no local failure message.

**Files** — `app/pages/clients/index.vue:83–109,312–333`, `app/pages/settings.vue:104–131,279–301`, `app/pages/invoices/index.vue`, `app/pages/invoices/[id]/index.vue:94–115,280–328`, `app/components/DeclarationBanner.vue:45–55,104–112`, `app/components/profile/TelegramNotifications.vue`.

- [ ] S4.1 Create a stable-width busy button with an immediate guard, action-specific text, an optional delayed spinner and one accessible status.
- [ ] S4.2 Apply it to saves, confirmations, invoice actions, filing and Telegram tests. Show local failure feedback for Mark as filed.
- [ ] S4.3 Show row-level progress for archive, duplicate and make-default actions after the menu closes. Restore retry on failure.
- [ ] S4.4 **Verify** — Confirm that double-clicking or pressing Enter twice sends one request, neighboring controls stay in place, and the same action can be retried after failure. Verify with a fast response and a two-second delay.

`pnpm test:e2e tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/invoice-payment.spec.ts tests/e2e/settings.spec.ts tests/e2e/entry.spec.ts`

**Proposed commit**

```text
Show progress on pending actions

Prevent repeated submissions and make action outcomes clear.
```

<a id="s5"></a>

### Stage 5 — Page transitions and navigation progress

**Goal** — Acknowledge slow routes while keeping the workspace stable.

**Browser finding.** During 1.2-second requests, Help stayed visible after selecting Clients, and Clients stayed visible after selecting Invoices. Neither destination displayed a skeleton or busy indicator during the sampled wait. A direct visit to Filed declarations also had no visible page content or skeleton during the sampled wait.

**Code finding** [inferred] Workspace children already fade up 8 px over 220 ms on mount. Several pages await data during setup, so the entrance only starts after the wait. Home waits for records, analytics and filings. The Ledger deep link waits for the list before requesting the selected record.

**Files** — `app/app.vue`, `app/layouts/default.vue`, `app/assets/css/workspace.css:264–276`, `app/pages/index.vue:22–25`, `app/pages/declarations.vue:20–22`, `app/pages/ledger.vue:88–90,145–157`, `app/pages/analytics.vue:35`, `app/pages/invoices/[id]/print.vue`.

- [ ] S5.1 Acknowledge navigation immediately. Show thin route progress after roughly 150 ms when the destination cannot render yet.
- [ ] S5.2 Render headings and section placeholders early, including a pending state for deep-linked Ledger records.
- [ ] S5.3 Use one content entrance. Keep the rail, toolbar and dock stationary, preserve history scroll and exclude invoice print.
- [ ] S5.4 **Verify** — Confirm that direct loads, forward/back navigation, interrupted routes and slow links always have a clear destination, with no stuck progress or delayed exits on fast routes.

`pnpm test:e2e tests/e2e/shell.spec.ts tests/e2e/help.spec.ts tests/e2e/ledger.spec.ts tests/e2e/invoices.spec.ts`

**Proposed commit**

```text
Show navigation progress on slow routes

Acknowledge slow routes while keeping the workspace stable.
```

<a id="s6"></a>

### Stage 6 — Skeletons and first-load layout

**Goal** — Reserve space for real content and avoid jumps on mobile.

**Browser finding.** At 390 px wide, the Ledger list placeholder started at y = 793 px. The first loaded record started at y = 467 px in the single-currency fixture. The placeholder layout stacked four large tiles in a single column. The real metrics used a compact two-column grid with a full-width final tile.

**Files** — `app/pages/ledger.vue:189–211`, `app/assets/css/workspace.css:394–399,531–559`, `app/pages/analytics.vue:78–86`, `app/pages/index.vue:67–80,104–166`, `app/components/profile/TelegramNotifications.vue:166–173`, `app/assets/css/main.css:216–223`.

- [ ] S6.1 Reuse the real metric grid, desktop table columns and mobile card layouts in initial list placeholders.
- [ ] S6.2 Cover Home, Analytics, Filed declarations and Assistant verification with section-sized placeholders.
- [ ] S6.3 Cover client details, invoice details and editor, Settings and Telegram with realistic header, document and form placeholders.
- [ ] S6.4 Hide decorative skeletons from assistive technology and provide one accessible status per loading region.
- [ ] S6.5 **Verify** — Confirm that the first list item appears near the start of its placeholder on mobile and desktop. Check one and two currencies, short and long lists, dark mode and reduced motion. Skip a placeholder flash on immediate responses. Stage 5 makes these placeholders visible on initial navigation.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/shell.spec.ts tests/e2e/analytics.spec.ts tests/e2e/client-detail.spec.ts tests/e2e/invoices.spec.ts tests/e2e/settings.spec.ts`

**Proposed commit**

```text
Match skeletons to responsive layouts

Reserve space for real content and avoid jumps on mobile.
```

<a id="s7"></a>

### Stage 7 — Attachments, uploads and previews

**Goal** — Reflect file changes without discarding unsaved edits.

**Browser finding.** After a simulated successful attachment deletion, the list refetched without the file. The open editor still showed its filename and a count of 1/10. The page refresh replaces the list while the editor holds a separate record object.

**Code finding** [inferred] Upload and delete spinners already exist. Image and PDF previews have no app-level loading, failure or recovery state. Adding files during record creation uses the general save message.

**Files** — `app/components/record/AttachmentManager.vue:29–81`, `app/components/record/AttachmentPreviewSheet.vue:48–82`, `app/components/record/Form.vue`, `app/components/record/EditDialog.vue`, `app/pages/ledger.vue:100,134–139,291–296`.

- [ ] S7.1 Synchronize the open editor and attachment count after each successful upload or removal. Preserve unsaved notes and amounts.
- [ ] S7.2 Show pending files or batches, animate only changed rows and use indeterminate progress unless actual transfer data is available.
- [ ] S7.3 Reserve preview space, fade in loaded images, and provide failure, retry and download options for image and PDF previews.
- [ ] S7.4 **Verify** — Confirm that a removed file disappears from the still-open editor, a new file appears once, failed operations preserve the previous list, and a slow or unsupported preview always leaves a way to download or close it.

`pnpm test:e2e tests/e2e/entry.spec.ts tests/e2e/ledger.spec.ts`

**Proposed commit**

```text
Keep attachment previews and counts current

Reflect file changes without discarding unsaved edits.
```

<a id="s8"></a>

### Stage 8 — Declaration Assistant steps

**Goal** — Keep the next instructions visible after long verification lists.

**Browser finding.** With ten verified fixture records at 390 × 844, choosing Use verified values left the next heading about 492 px above the viewport. Focus landed on the document body. The opening instructions were easy to miss.

**Files** — `app/pages/declaration-assistant.vue:80–113,223–278,402–489`, `app/components/DeclarationHero.vue`, `app/components/DeclarationEntryValues.vue`.

- [ ] S8.1 Keep the hero stable, advance the step indicator and checkmarks, and give each section a short entrance.
- [ ] S8.2 Move focus to the new heading and bring it into view on forward and backward navigation. Add descriptive verification progress.
- [ ] S8.3 Preserve locked mismatch states, request cancellation on month changes and the floating values window lifecycle.
- [ ] S8.4 **Verify** — Confirm that forward, back, retry and completion work with keyboard and touch, including a long record list. The correct heading is visible without manual scrolling, reduced motion remains immediate, and late responses cannot bring back a previous month.

`pnpm test:e2e tests/e2e/declaration-assistant.spec.ts`

**Proposed commit**

```text
Guide focus through declaration steps

Keep the next instructions visible after long verification lists.
```

<a id="s9"></a>

### Stage 9 — Lists, tables, cards and editable rows

**Goal** — Preserve context when lists refresh or individual rows change.

**Browser finding.** Opening the toolbar tax calendar on Filed declarations replaced a visible history row with four skeleton bars until the shared filings request completed. The popover's refresh affects the list behind it.

**Code finding** [inferred] Rows and cards have hover treatment, but changes to recent records, clients, invoice status, bank accounts and invoice line items generally swap immediately or replace the whole list.

**Files** — `app/components/FilingCalendar.vue:11`, `app/pages/declarations.vue:42–49`, `app/components/ledger/Table.vue`, `app/components/ledger/CardList.vue`, `app/pages/clients/index.vue`, `app/pages/invoices/index.vue`, `app/components/invoice/Editor.vue:360–405`, `app/pages/settings.vue`.

- [ ] S9.1 Keep history visible during calendar refreshes. Update filtered and paginated lists as a group without staggering rows.
- [ ] S9.2 Reveal added rows, highlight edits and status changes, and collapse removed rows after confirmation in tables and cards.
- [ ] S9.3 Focus newly added invoice lines, restore focus on removal and make interactive rows keyboard operable.
- [ ] S9.4 **Verify** — Confirm that calendar refreshes keep history in place, an edit leaves neighboring rows stable, and removing the final row reveals the appropriate empty state. Test both table and card layouts with a page of 50 records. Coordinate with stage 1.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/shell.spec.ts tests/e2e/settings.spec.ts`

**Proposed commit**

```text
Animate changes to individual list items

Preserve context when lists refresh or individual rows change.
```

<a id="s10"></a>

### Stage 10 — Modals, drawers and nested overlays

**Goal** — Keep a single backdrop and focus owner during record edits.

**Browser finding.** Record details and its backdrop already animate in over 300 ms and out over 180 ms. Choosing Edit mounted the incoming and outgoing panels and both backdrops at the same time. Reduced motion disabled the tested Add record animation.

**Files** — `app/assets/css/controls.css:170–272`, `app/pages/ledger.vue:119–132`, `app/components/record/ViewDialog.vue`, `app/components/record/CreateDialog.vue`, `app/components/AppBottomNav.vue`, `tests/e2e/design-system.spec.ts:77–101`.

- [ ] S10.1 Coordinate View → Edit and View → Delete under a continuous backdrop. Retain the standalone 300 ms entrance and 180 ms exit.
- [ ] S10.2 Keep outgoing content populated through dismissal and stabilize panels as validation messages appear.
- [ ] S10.3 Return focus from nested attachment previews. Preserve the edge direction of More and Preview.
- [ ] S10.4 **Verify** — Confirm that the backdrop does not darken twice, only one panel accepts input, Escape closes the correct layer and focus returns to a useful control. Include quick reopen, phone keyboard, sticky footer and reduced-motion checks.

`pnpm test:e2e tests/e2e/design-system.spec.ts tests/e2e/ledger.spec.ts tests/e2e/shell.spec.ts`

**Proposed commit**

```text
Coordinate dialog and drawer transitions

Keep a single backdrop and focus owner during record edits.
```

<a id="s11"></a>

### Stage 11 — Tabs, segmented controls and navigation

**Goal** — Make selection changes clear while preserving draft input.

**Code finding** [inferred] The appearance toggle has a moving indicator, and the desktop rail already transitions. Settings tabs and the narrow invoice Form/Preview control change panel content abruptly. The mobile dock primarily changes color. Menus, selects and popovers already have short entrance and exit styles.

**Files** — `app/pages/settings.vue:137–145,272–275`, `app/components/invoice/Editor.vue:222–250`, `app/components/AppearanceToggle.vue`, `app/components/AppBottomNav.vue`, `app/assets/css/workspace.css:116–167,497–531`, `app/assets/css/controls.css:273–285`.

- [ ] S11.1 Use the appearance selector as a reference for tab and segmented-control indicators, including analytics.
- [ ] S11.2 Fade Settings panels and narrow invoice Form/Preview views without losing draft state.
- [ ] S11.3 Add mobile dock press and selection feedback, maintain keyboard focus, and reflect calendar state through its chevron and refresh cue.
- [ ] S11.4 **Verify** — Confirm that switching tabs never loses draft input, the active destination remains clear through More, and rapid tab changes do not leave stacked panels or stale selections.

`pnpm test:e2e tests/e2e/settings.spec.ts tests/e2e/invoices.spec.ts tests/e2e/shell.spec.ts tests/e2e/analytics.spec.ts`

**Proposed commit**

```text
Smooth tab and navigation changes

Make selection changes clear while preserving draft input.
```

<a id="s12"></a>

### Stage 12 — Copy buttons, alerts and notifications

**Goal** — Report copying accurately in the page and detached window.

**Code finding** [inferred] Copy icons switch to checkmarks in several places. The treasury action sets its success state before the clipboard promise settles. The shared copy helper awaits it but has no local failure feedback or timer reset on rapid copies. Declaration entry fields already handle failure, reset the timer and copy from the correct window.

**Files** — `app/composables/useCopy.ts`, `app/pages/declaration-assistant.vue:115–121,526–529`, `app/components/DeclarationEntryValues.vue:114–132`, `app/components/StatCard.vue`, `app/components/analytics/TaxReserveCard.vue`, `app/app.vue`.

- [ ] S12.1 Wait for clipboard success before showing a checkmark, including the treasury action. Use the correct document for detached fields.
- [ ] S12.2 Reset the confirmation timer on repeat copies, announce the result once and offer manual copy on failure.
- [ ] S12.3 Transition inline alerts near their controls, preserve Sonner motion and avoid covering confirmation actions.
- [ ] S12.4 **Verify** — Confirm that denied clipboard access never displays success, a second copy gets a full confirmation interval and copying still works in the detached values window. No toast should obscure a required confirmation action.

`pnpm test:e2e tests/e2e/declaration-assistant.spec.ts tests/e2e/shell.spec.ts tests/e2e/analytics.spec.ts`

**Proposed commit**

```text
Confirm successful clipboard actions

Report copying accurately in the page and detached window.
```

<a id="s13"></a>

### Stage 13 — Analytics, totals and hero artwork

**Goal** — Keep chart selections and financial values easy to follow.

**Code finding** [inferred] Threshold widths and monthly bar heights already transition. Switching FX currency replaces the plotted series, axis labels and selected detail immediately. Monthly bars respond to hover and click, while FX points also respond to focus. The hero already has a 700 ms illustration entrance and a 12-second mesh cycle.

**Files** — `app/components/analytics/MonthlyTurnoverChart.vue:93–120,221–227`, `app/components/analytics/FxRateTrendCard.vue:244–390`, `app/components/analytics/ThresholdProgressCard.vue`, `app/components/FinancialHero.vue`, `app/components/OverviewMesh.vue`.

- [ ] S13.1 Crossfade chart series and labels together during FX currency and range changes. Keep tooltip tracking immediate.
- [ ] S13.2 Update monthly details on keyboard focus as well as hover and touch.
- [ ] S13.3 Highlight new totals and transition threshold progress without counting through intermediate values or replaying the hero.
- [ ] S13.4 **Verify** — Confirm that quick year and currency changes always leave the summary, labels and chart in agreement. Hover, touch and keyboard show the same month. No animation should delay reading the final figure.

`pnpm test:e2e tests/e2e/analytics.spec.ts tests/e2e/shell.spec.ts`

**Proposed commit**

```text
Coordinate chart and metric transitions

Keep chart selections and financial values easy to follow.
```

## Edge cases

| Scenario | Expected handling |
| --- | --- |
| Fast response or cancelled navigation | No flashing or stuck loader |
| Older request resolves last | Only the latest selection updates the screen |
| Failed refresh | Preserve valid same-query results and show a contextual warning |
| Changed period or currency | Hide stale amounts until matching data arrives |
| Reduced motion | Show meaningful status without travel, shimmer or looping effects |
| Modal closes during a request | Preserve dismissal content and avoid stealing focus on completion |
| Print or detached window | Keep A4 output static and preserve the active document for copy feedback |

## Definition of done

- [ ] All stages S0–S13 have verification notes and reviewed outcomes.
- [ ] Regression checks cover the reproduced loading, focus, stale-data and overlay issues.
- [ ] Check keyboard and touch, narrow and wide layouts, light and dark themes, reduced motion, immediate and delayed responses, failure and retry.
- [ ] Confirm no changes to financial arithmetic, fixed A4 print output or vendored UI primitives.
- [ ] Record final lint, typecheck, unit, browser and production build results, including any checks that could not run.
