## Summary

# Ledgeruli motion and loading plan

**Implementation through S13, including S10A, is committed and ready for manual review.** Verification remains pending. The S0 baseline is in `077ee01`, the icons and S1–S2 in `9f71aad`, and S3 in `59a30a6`.

This is the UI polish checklist for the 12 December 2026 audit of `ui-polish` at `a0fa8c4`. The local design reference is `docs/DESIGN.md`.

**Scope** — Improve how existing states look and transition. Tune motion, icons, loaders, skeletons, layout stability and accessible feedback in [/design-system](http://localhost:3000/design-system) using the same components and styles as the app. Preview each change there before applying it across screens.

**Scope correction, 12 December** — Functional fixes are cancelled for this plan. Leave request handling, calculations, validation rules, data synchronization, submission logic and clipboard behavior unchanged. If a screen lacks a reliable state for an effect, demonstrate it with sample data in the design system and note the gap. Never infer success from elapsed time.

The audit covered source review and selected Chromium flows at 1366 × 850 and an emulated 390 × 844. API delays, errors, amounts and attachment changes came from intercepted test responses. No live records were changed. Physical devices, production traffic and the full theme matrix remain unverified.

## Progress

Update this table and the numbered checkboxes together. An unchecked item starts as `pending`. Mark the active item `in_progress`, check it when complete, and record a reason for any cancellation. Mark a stage `completed` only after verification. Record the date, results and any outstanding gaps in the last column. On 12 December the owner requested one review after the remaining implementation stages. All verification items stay open until authorized and completed.

| Stage | Component | Priority | Effort estimate | Status | Verification notes |
| --- | --- | --- | --- | --- | --- |
| [S0](#s0) | Shared motion and loading patterns | Foundation | Medium | in_progress | Baseline completed at 077ee01 on 12 December 2026. Animated icon verification pending. |
| [S1](#s1) | Filter, search and pagination feedback | High | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S2](#s2) | Form loaders, validation and [animated numbers](#animated-numbers) | High | Medium | in_progress | Forms and app-wide NumberFlow integration implemented 12 December 2026. Manual review and verification pending. |
| [S3](#s3) | Empty, error and retry panel transitions | High | Medium | in_progress | Committed in `59a30a6` on 12 December 2026. Verification pending. |
| [S4](#s4) | Buttons, loaders and action feedback | High | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S5](#s5) | Page transitions and navigation progress | High | Medium–large | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S6](#s6) | Skeletons and first-load layout | High | Large | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S7](#s7) | Attachment rows, upload indicators and previews | High | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S8](#s8) | Declaration Assistant step transitions | High | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S9](#s9) | Lists, tables, cards and editable rows | Medium | Large | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S10](#s10) | Modals, drawers and nested overlays | Medium | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S10A](#s10a) | Dropdown morphing, selects, menus and popovers | Medium | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S11](#s11) | Tabs, segmented controls and navigation | Medium | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S12](#s12) | Copy buttons, alerts and notifications | Medium | Small | in_progress | Implemented 12 December 2026. Manual review and verification pending. |
| [S13](#s13) | Analytics, totals and hero artwork | Lower | Medium | in_progress | Implemented 12 December 2026. Manual review and verification pending. |

## Review guide

The following commits group S4–S13 by shared component or screen. Use the commit IDs to locate the changes behind review annotations.

| Area | Commit |
| --- | --- |
| Overlays, selection and row motion | `81d6fc8` |
| Action buttons and clipboard feedback | `6cc2422` |
| Appearance icons | `cf9236d` |
| Page transitions, navigation and skeletons | `daec16b` |
| Ledger, record dialogs and attachments | `f9963bc` |
| Clients, settings and Telegram | `9542608` |
| Invoice editor and document actions | `37f4449` |
| Home and declaration steps | `d1661e4` |
| Analytics charts and thresholds | `de1ce2e` |
| Design system gallery and timing controls | `2db8908` |

Use [Design system](http://localhost:3000/design-system) → Components to jump between examples. Timings applies to the whole tab until reset or reload. Each example uses local data. Copy controls write to the clipboard and links to application routes open the actual workspace.

| Stage | Example | What to annotate |
| --- | --- | --- |
| S4 | [Buttons](http://localhost:3000/design-system#s-buttons) | Compare fast, delayed and failed sends and deletes. Try Cancel, Download sample and Copy. Adjust Button result drawing in Timings. |
| S5 | [Page transitions](http://localhost:3000/design-system#s-pages) | Compare Switch page with Slow navigation. Cancel or reverse a switch. Check real Back navigation separately. |
| S6 | [Skeleton](http://localhost:3000/design-system#s-skeleton) | Switch page layouts and toggle Include EUR. The first Ledger request reserves three metrics until the response establishes whether EUR exists. |
| S7 | [Sheets and file previews](http://localhost:3000/design-system#s-sheets) | Add and remove long names. Open an image and the slow sample PDF. The PDF uses the browser's iframe load event, which cannot confirm its internal viewer rendered every page. |
| S8 | [Declaration steps](http://localhost:3000/design-system#s-steps) | Scroll past ten records, move forward and back and try a mismatch. The actual verification region uses the section skeleton and a status announcement. |
| S9 | [Lists and pagination](http://localhost:3000/design-system#s-lists) | Add, edit and delete. Compare cards with tables. Filters and page changes replace the group. Check line item focus in an actual unsaved invoice draft. |
| S10 | [Overlays](http://localhost:3000/design-system#s-overlays) · [Record details](http://localhost:3000/design-system#s-lists) | Try rapid dismissal, View → Edit and View → Delete. Compare the bottom drawer and right-hand preview. |
| S10A | [Dropdowns and menus](http://localhost:3000/design-system#s-menus) | Start with the Ledger year and month selectors. Compare nested menus and calendar placement near screen edges. Entry and exit are tunable separately. |
| S11 | [Tabs](http://localhost:3000/design-system#s-tabs) · [Switches](http://localhost:3000/design-system#s-switches) | Compare different label widths, Settings drafts, the narrow invoice preview and the mobile dock. |
| S12 | [Feedback](http://localhost:3000/design-system#s-feedback) | Copy the sample repeatedly, retry the warning and stack sample toasts. The treasury check now waits for the existing clipboard write to succeed. |
| S13 | [Banners, totals and charts](http://localhost:3000/design-system#s-analytics) | Change thresholds, date range and FX currency. Move between points by pointer and keyboard. Tooltips show the current rate immediately while detail totals roll. |

**Review status, 12 December 2026** — No new tests, lint, typecheck, builds, automated browser checks or screenshots were run for this implementation pass. Audit observations below describe the original screens. Log annotations by stage, screen, action and expected change. Keep the production icon rollout and definition of done open for review.

### Invoices review · 12 December 2026

The six annotations below apply to shared controls. Implementation is ready for manual review.

- [x] 1 · S5. Reduce workspace top padding while preserving the horizontal gutters.
- [x] 2 · S5. Reserve the viewport scrollbar gutter and avoid adding the same space again when Reka locks scrolling.
- [x] 3 · S11. Remove the visible Main and Account captions. Retain the navigation landmarks and their accessible names.
- [x] 4 · S10A. Size row menus for single-line actions. Include Download PDF in the [sample row menu](http://localhost:3000/design-system#s-buttons).
- [x] 5 · S10A. Keep pointer highlighting separate from keyboard focus outlines on options and menu items.
- [x] 6 · S10A. Match item-aligned select insets, hide the underlying trigger while open and share the [invoice status filter](http://localhost:3000/design-system#s-menus) with the gallery.
- [x] 7 · S10A. Remove extra group padding in the Ledger year and invoice status lists. Derive the outer menu radius from the option radius, uniform padding and border.
- [x] 8 · S10A. Separate adjacent select options by 3px so hover and selection highlights stay distinct without changing the outer inset.
- [ ] **Verify after review** — Compare the first and last highlighted options in the Ledger year and invoice status lists with their gallery examples. Check the corners during opening and dismissal.
- [ ] **Verify after review** — Navigate between long and short pages. Compare the header and sidebar at the annotated width. Inspect row actions, invoice status and page sizes with the mouse and keyboard, including switching input methods while the list is open.

### Analytics review · 12 December 2026

The first four changes are committed in `0c3107d`, the grid in `bd0ee9c` and the header, threshold and totals revisions in `2fa5404`.

- [x] 1 · S13. Remove the monthly tax reserve from Analytics and its gallery example. Leave declaration screens and the analytics response unchanged.
- [x] 2 · S6, S13. Give annual totals a full-width row with four cards or five when EUR is present. Wrap on narrower layouts and update the Analytics skeleton.
- [x] 3 · S13. Start each chart when 60% of the plot enters view. Grow income bars from zero and raise the FX area, line and circular markers from the bottom gridline. Preserve the existing rate scale and final values.
- [x] 4 · S13. Give monthly income bars one shared frame for hover, keyboard focus, press and selection. Match its corner radius to the bar radius plus the inset. Keep the entire month column interactive.
- [x] 5 · S6, S13. Share a four-column `BentoGrid` across Analytics, its skeleton and the gallery. Use `BentoGridCard` to place two limit cards in one compact row, annual totals across the next row and each populated chart across four columns and two rows.
- [x] 6 · S13. Remove the Analytics eyebrow and reduce the space above its separator to 12 px.
- [x] 7 · S13. Show the actual percentage inside each Analytics progress bar, including above 100%. Use a circled check for Under limit. Keep the compact Home layout intact.
- [x] 8 · S13. Show annual income in USD and optional EUR first, then GEL, tax and payments.
- [x] 9 · S13. Keep the original status gradients. Group the title and period, put the status badge on the right, and emphasize the amount used over the cap. Keep percentages in the bar. Replace zero remaining with the next step when over the limit.
- [x] 10 · S13. Connect the selected month to its detail panel with a single moving highlight and curved joins. Use the same selection for hover, focus and touch in Analytics and the gallery.
- [x] 11 · S13. Fade each bento card in once on Home and Analytics. Stagger cards entering together by 70 ms and fade each for 260 ms. Show skeletons and reduced-motion views immediately.
- [ ] **Verify after review** — Use **Replay grid** in [Banners, totals and charts](http://localhost:3000/design-system#s-analytics). Compare both pages on desktop and mobile, scroll to the charts and back, and check keyboard focus and reduced motion. Adjust **Bento card fade** and **Delay between bento cards** in Timings.
- [ ] **Verify after review** — Move across the first, middle and last months in both ranges. Check the join on narrow layouts, with keyboard focus and with reduced motion.
- [ ] **Verify after review** — Compare the revised limit cards in both themes and on narrow screens. Check the reading order, progress label contrast and warning notes.
- [ ] **Verify after review** — Compare Empty, Normal, Warning and Exceeded in the gallery, including reduced motion. Check the percentage at the start and end of the fill and compare totals with and without EUR.
- [ ] **Verify after review** — Compare the two limits with one and two warnings, check the alignment of the tracks, then narrow the layout and confirm the notes and totals remain readable.
- [ ] **Verify after review** — Compare the highlight around a full bar, a short bar and an empty month with the pointer and keyboard on desktop and mobile.
- [ ] **Verify after review** — Compare both annual layouts and use Replay charts in [Banners, totals and charts](http://localhost:3000/design-system#s-analytics). Review first appearance, range and currency changes, point focus, single-point series and reduced motion. Adjust Chart rise from baseline in Timings, initially 720 ms.

### Home review · 12 December 2026

- [x] Render the filing countdown as plain text. Keep NumberFlow on monetary totals.
- [x] Use the shared bento grid for Recent records, the annual limit and their loading placeholders. Let Recent records fill the row when the limit is unavailable.
- [x] Group filing dates under the return month, emphasize the deadline and separate overdue returns. Show the current period separately when it differs.
- [x] Use a plus button in Recent records with an accessible Add record label.
- [x] Reduce the Home countdown headline by about 9% while preserving the other banners.
- [ ] **Verify after review** — Open Add record by pointer and keyboard from the plus button.
- [ ] **Verify after review** — Compare empty and populated cards side by side and stacked. Check the countdown, animated amounts and calendar before opening, during filing and with an overdue return.

### Ledger and workspace review · 12 December 2026

- [x] Match the tax calendar’s outer corners to its inset panels and use the same radius for the animated clip. Document the nested corner rule in `AGENTS.md`.
- [x] Reduce shared page titles to 30–42 px.
- [x] Move the version from the sidebar and mobile More drawer to Settings → About.
- [x] Reduce sidebar brand padding to 15 px above and below in both states, aligning the logo with the toolbar.
- [x] Remove the sidebar dot and retain the active background, text weight and accessible current page.
- [x] Join the active sidebar row to the workspace with the page background and curved corners above and below. Keep the same treatment for main and account links in both sidebar widths.
- [x] Slide one selection vertically past intervening desktop links. Keep both curved joins attached to the workspace throughout. Retarget from the current position when navigation changes during the slide.
- [x] Keep the indicator in `AppSidebar.vue` to remove the unresolved component import. Reattach its observers when returning to desktop from the mobile layout.
- [x] Lighten the dark sidebar and hover surfaces. Keep the active row and curved joins the exact workspace color beneath the labels. Preserve light mode.
- [ ] **Verify after review** — Try adjacent links, Home → Settings and a rapid reversal. Check both sidebar widths, light and dark themes, keyboard navigation and reduced motion. Adjust **Sidebar selection** in Timings, initially 264 ms.
- [ ] **Verify after review** — Compare Home, Analytics and Settings in light and dark themes. Check the joins, focus outline and icon alignment while collapsing and expanding the sidebar.
- [ ] **Verify after review** — Inspect calendar corners during opening and closing, including overdue returns. Compare title sizes and both sidebar states. Open About on desktop and mobile.

## Motion baseline

The app already has panel and drawer motion, a sliding appearance indicator, sidebar transitions, button press feedback, animated hero artwork, skeletons and chart transitions. Preserve these where they work. Use the following starting values for visual review.

| Interaction | Proposed timing |
| --- | --- |
| Press feedback | 80–120 ms |
| Hover and focus | 120–160 ms |
| Icon swap or loader delay | 150 ms |
| Inline feedback | 160–180 ms |
| Section reveal | 180–220 ms |
| Page entrance / exit | 200–240 / 100–140 ms |
| List movement | 200–260 ms |
| Panel entrance / exit | 300 / 180 ms |
| Dropdown expansion / collapse | 150–200 / 100–150 ms |
| Rail and appearance | 320 ms |
| Appearance icon drawing | System 1,000 ms · Light 900 ms · Dark 600 ms |
| Numbers from zero / live updates | 640 / 260 ms |
| Chart updates | 300–400 ms |
| Skeleton cycle | 1,600 ms |

## Animated numbers

The 12 December revision replaces the planned amount fade with [NumberFlow for Vue](https://number-flow.barvian.me/vue/). Use [Animated numbers](http://localhost:3000/design-system#s-numbers) to replay the entrance, type a sample USD amount and try presets that change digit counts or switch to compact notation. The Timings editor controls **Numbers from zero** and **Live number updates** separately.

`MoneyValue` is static by default. Use `motion="enter"` for banners and key totals, `motion="live"` for interactive values and `AnimatedNumber` for equivalent non-currency figures. Keep all table cells, repeated rows, mobile cards, attachment lists, pagination figures and invoice documents static. Reserve space using the exact text. Only the decorative layer rolls. Keep inputs, dates and identifiers static. Show plain text for reduced motion, unsupported animation features or a value that cannot be reproduced exactly.

- [x] S2.5 Add shared number motion, the interactive preview and two timing controls. Start from zero on first visibility and transition directly between later values.
- [x] S2.6 Apply NumberFlow selectively to banners, overview metrics, client totals, the invoice editor total, declaration summaries and interactive analytics. Leave repeated values static in the app and gallery.
- [x] S2.7 Animate converted amounts as the user types in Record and Mark paid. Keep existing decimal calculations, copy sources and print formatting.
- [ ] S2.8 **Verify after review** — Compare first visibility, fast typing, blank and invalid input, chart changes, compact values, decimal precision, copied text and reduced motion. Check that filtering, pagination and layout changes leave all row numbers static, including the detached declaration table and A4 invoice.

## Animated status icons

Use the shared `StatusIcon` component by role. Preview all five roles at [Animated icons](http://localhost:3000/design-system#s-icons). Action labels and status messages must still make sense with the icon hidden. Each pending operation gets one progress indicator. Keep existing action guards intact and use `useDelayedLoading` to skip loaders on responses faster than 150 ms.

| Role | Iconify source | Where it belongs | Rollout |
| --- | --- | --- | --- |
| `button` | `svg-spinners:ring-resize` | Inside the action being processed, with a stable label area. Include saves, uploads, removals and submissions. | S4, S7, S8 |
| `form` | `svg-spinners:3-dots-bounce` | Beside a pending field or form calculation such as an exchange rate. Avoid a second loader for a submit button already showing progress. | S2 |
| `data` | `svg-spinners:blocks-shuffle-3` | Once per waiting page or data region when no useful content or matching skeleton is ready. Keep valid results visible during refresh. | S1, S3, S5, S6, S8 |
| `danger` | `line-md:alert-loop` | One warning beside the destructive confirmation prompt. Keep ordinary row actions static. The confirm button uses the ring while the operation runs. | S4, S10 |
| `success` | `line-md:confirm-circle` | Draw once after a successful save or submission. Replay on the next confirmed success. Keep persistent status badges static. | S4, S8, S12 |
| Delete | `line-md:trash` | On confirmed deletion, use the button if it persists or the confirmation toast if the row or dialog disappears. | S4, S7, S10 |
| Cancel | `line-md:cancel` | Draw during dismissal, capped at the panel exit time. | S4, S10 |
| Send | `line-md:telegram` | Only on the initiating reminder button after Telegram send succeeds. | S4 |
| Download | `line-md:download` | Acknowledge the browser handoff or opening the invoice print view. | S4, S7 |
| Copy | Lucide `Check` | Show immediately after a successful clipboard write for 800 ms. Skip the ring and stroke drawing. | S12 |

Use one persistent live region per operation. Keep icons decorative. Under reduced motion or print, show complete, static shapes. Keep print documents free of loading overlays.

The shared component in `app/components/StatusIcon.vue` uses the SVG geometry from `@iconify-json/svg-spinners` 1.2.4 and `@iconify-json/line-md` 1.2.16. The original animation sequences are adapted to CSS so the design-system timing editor and device motion preferences work together. Ring resize, dot bounce, block shuffle, alert pulse and confirmation draw default to 1,500, 1,050, 2,400, 3,000 and 800 ms respectively. The 150 ms loader delay is independent of these durations. `app/lib/statusToast.ts` provides the shared success notification. Credits and MIT notices are in `public/status-icon-licenses.txt`.

### Production icon rollout

S0 supplies the icons and examples. Check each item below after review of the production screens that expose the corresponding state. Record any unavailable states alongside the stage.

- [ ] **Buttons · S4, S7, S8.** Replace existing action spinners and add the ring to pending saves, confirmations, uploads, removals and filing submissions. Keep button dimensions stable.
- [ ] **Forms · S2.** Place the bouncing dots next to the pending exchange rate in Record and Mark paid. Clear them on success, error or cancellation.
- [ ] **Pages and data · S1, S3, S5, S6, S8.** Use the blocks for a blank waiting surface. Check initial load, filters, retries and declaration verification without duplicating skeletons or navigation progress.
- [ ] **Destructive confirmations · S4, S10.** Use the warning loop in delete and void prompts. Switch to action progress when confirmed. Keep idle menu and row icons still.
- [ ] **Success · S4, S8, S12.** Use the one-shot check in the relevant control or success toast after a confirmed save or submission. Failed and cancelled requests must never show it.

- [ ] **Action results · S4, S12.** Review Delete, Cancel, Send, Download and Copy in the gallery and production controls. Confirm the result never plays on a failed request.

## Stage checklists

Paths are relative to the project root. Line numbers refer to the audit revision. Present the combined changes for owner review before verification. Only after user sign-off or an explicit testing request, run the authorized checks. The planned checks are `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and the focused Playwright command listed below. Record the results above. Proposed commits are for future review.

<a id="s0"></a>

### Stage 0 — Shared motion and loading patterns

**Goal** — Set consistent defaults for page, control and overlay transitions.

Use the existing Vue, CSS and Reka conventions to align motion across the app. Keep the existing modal, drawer, sidebar, appearance and hero effects as the baseline.

**Files** — `app/assets/css/main.css`, `app/assets/css/controls.css`, `app/assets/css/workspace.css`, `app/pages/design-system.vue`, `app/components/design-system/`, `app/components/FinancialHero.vue`, `app/components/OverviewMesh.vue`, `app/components/record/AttachmentPreviewSheet.vue`, `app/composables/useDelayedLoading.ts`, `tests/e2e/design-system.spec.ts`, `AGENTS.md`

- [x] S0.1 Group existing durations and easing into shared CSS variables. Keep the Reka slot and data-state selectors.
- [x] S0.2 Add examples for instant, delayed, failed and retried requests to the design-system page.
- [x] S0.3 Document how to announce progress once per region and handle reduced motion.
- [x] S0.4 **Verify** — Confirm that controls show immediate feedback, delayed loaders skip fast responses, and reduced motion leaves readable status text without movement.
- [x] S0.5 Share the same motion controls between the gallery and app, including portalled menus. Add live timing previews, reset and CSS export.
- [x] S0.6 Make the gallery navigable and cover dropdowns, menus, switches, fields, overlays and feedback.
- [x] S0.7 Exercise the app’s actual lists, filtering, pagination, dialogs, financial cards and charts with local sample data.
- [x] S0.8 Verify gallery interactions, cross-route consistency, reduced motion and responsive layouts.
- [x] S0.9 Show the shared Ledger month and year selector directly in Dropdowns and menus, starting at All years. Keep the separate sample list filter interactive.
- [x] S0.10 Add the five Iconify assets as shared role-based icons with static fallbacks, source attribution and adjustable timings.
- [x] S0.11 Add interactive design-system examples and connect each role to the planned adoption stages.
- [ ] S0.12 After review, verify all five icons, simultaneous instances, timing changes, replay, the 150 ms delay, light and dark modes, and reduced motion.

`pnpm test:e2e tests/e2e/design-system.spec.ts tests/e2e/shell.spec.ts tests/e2e/settings.spec.ts tests/e2e/ledger.spec.ts tests/e2e/analytics.spec.ts --workers=3`

**Animated icon extension** — Ready for review at [Animated icons](http://localhost:3000/design-system#s-icons), [Loading states](http://localhost:3000/design-system#s-loading) and [Overlays](http://localhost:3000/design-system#s-overlays). Tests are prepared and pending approval. The results below cover the earlier baseline only.

**Baseline gallery verification on 12 December 2026** — After user sign-off, lint and the isolated production build passed on `077ee01`. The first concurrent run hit setup timeouts. All 268 Vitest tests and 35 Chromium tests passed when run separately, including timing overrides across routes and reset. Direct comparisons with sample responses matched the gallery and Ledger year choices, disabled month state, available months after selecting 2026, and 16 px popup corners. Both desktop and emulated touch layouts used a 150 ms entrance in light mode and no entrance animation in dark mode with reduced motion.

**Verification on 12 December 2026** — The simulated 50 ms request finished without a loader. The delayed request showed no indicator at 149 ms and displayed one at 150 ms. Retry retained keyboard focus and ignored repeated activation. Chromium showed a 100 ms button press at 1366 × 850 in light mode. At 390 × 844 in dark mode with reduced motion, presses changed opacity, the loader and skeleton stayed still, and status text remained visible. Screen reader audio and physical devices were not tested. The production build ran in an isolated copy with the same dependencies to preserve the running dev server.

**Baseline verification note** — Typecheck reported the same pre-existing TS2345 in `NativeSelect.vue:37` as on `95838df`.

**Committed as `077ee01`**

```text
Define shared motion timings

Set consistent defaults for page, control and overlay transitions.
```

<a id="s1"></a>

### Stage 1 — Filter, search and pagination feedback

**Goal** — Make it clear which results are refreshing without shifting the surrounding controls.

**Browser finding.** Searching Clients replaced a populated table with six placeholder bars while the old pagination remained visible.

**Files** — `app/components/FilterResults.vue`, `app/components/design-system/Records.vue`, `app/components/SearchInput.vue`, `app/components/DataPagination.vue`, `app/components/ledger/MonthFilter.vue`, `app/assets/css/controls.css`, `app/pages/ledger.vue`, `app/pages/clients/index.vue`, `app/pages/invoices/index.vue`.

- [x] S1.1 Give search, filter and pagination controls consistent hover, press, focus and selected states. Use S10A for popup motion.
- [x] S1.2 Show one delayed refresh cue near the active filter or result area. Reserve the blocks icon for a blank region without a useful skeleton.
- [x] S1.3 Keep the table header and pagination stable. Fade results in as a group when the existing loading state ends. Coordinate with S9.
- [x] S1.4 **Verify** — Compare instant and slow searches, period changes and pagination. Look for placeholder flashes, jumping controls, lost focus or overlapping indicators.

**Manual review** — In [Lists and pagination](http://localhost:3000/design-system#s-lists), compare Instant, 80 ms and 1.2 s. Search for “Design”, clear the search and advance a page. Select a year with no samples and return to 2026 to see the blocks. Compare the same controls in Ledger, Clients and Invoices. The gallery delay is local to sample data.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/analytics.spec.ts`

**Proposed commit**

```text
Polish filter and pagination feedback

Keep controls steady while results transition into view.
```

<a id="s2"></a>

### Stage 2 — Form loaders and validation transitions

**Goal** — Keep field feedback easy to read and prevent form footers from jumping.

**Browser finding.** In the record form, a previous conversion remained visible beside “Fetching…” during a currency change.

**Code finding** [inferred] Field errors can move a modal footer when they appear.

**Files** — `app/components/RateFeedback.vue`, `app/components/FieldFeedback.vue`, `app/components/design-system/RatePreview.vue`, `app/pages/design-system.vue`, `app/assets/css/controls.css`, `app/components/record/Form.vue`, `app/components/invoice/PayDialog.vue`, `app/components/invoice/Editor.vue`, `app/components/client/ClientDialog.vue`, `app/components/profile/BankAccountDialog.vue`, `app/components/profile/TelegramNotifications.vue`, `app/pages/settings.vue`.

- [x] S2.1 Reserve a consistent line for the exchange rate and conversion. While the existing lookup is pending, show the pending presentation in that space.
- [x] S2.2 Use delayed form dots beside the lookup label in Record and Mark paid. Roll the conversion from zero on first display, then update the digits as the amount changes.
- [x] S2.3 Fade existing validation messages into place. Keep fields, focus rings and modal footers steady across client, profile, bank and invoice forms.
- [ ] S2.4 **Verify** — Preview idle, pending, result and error states in narrow and wide forms. Check that the amount and loader never overlap and keyboard focus stays visible.

**Manual review** — In [Form controls](http://localhost:3000/design-system#s-form), switch between Record and Mark paid. Try Idle, Unavailable and Replay lookup. Change currency during the 1.2-second sample lookup, then clear the amount after the rate appears. Change Amount validation from −40 to 40 to see the hint replace the error. The gallery uses local sample rates. Real forms keep their existing requests, arithmetic and validation.

`pnpm test:e2e tests/e2e/entry.spec.ts tests/e2e/invoice-payment.spec.ts tests/e2e/profile.spec.ts tests/e2e/clients.spec.ts`

**Combined progress commit for the S0 icons, S1 and S2**

```text
Polish filters, forms and animated feedback

Keep controls and field feedback steady while data refreshes.
Share status icons and number motion with the design system and
keep table rows static so long lists remain easy to scan.
```

<a id="s3"></a>

### Stage 3 — Empty, error and retry panel transitions

**Goal** — Make the transition between existing placeholders, empty panels, alerts and content feel consistent.

**Scope** — Analytics, Filed declarations and Declaration Assistant share a retry panel. Home, return totals, the filing calendar, Telegram settings and the record form keep warnings beside the affected content. Ledger, Clients and Invoices inherit the shared empty and no-match layouts. Request handling and error classification stay unchanged.

**Shared components** — `app/components/EmptyState.vue`, `RetryPanel.vue`, `RetryButton.vue`, `app/assets/css/workspace.css` and the gallery examples in `app/components/design-system/States.vue` and `Controls.vue`.

- [x] S3.1 Align the icon, heading, message and action in existing empty and no-match panels. Fade the panel in as one unit.
- [x] S3.2 Use the same spacing and entrance timing for existing error panels. Keep inline warnings close to the affected region.
- [x] S3.3 Keep the error visible during retries. Reserve space for both button labels and show a ring after 150 ms on the initiating button. Use blocks only when a blank waiting area has no other progress cue.
- [ ] S3.4 **Verify** — Replay loading → empty, error → retry and retry → content in the gallery. Check panel height, focus visibility and duplicate indicators.

**Manual review** — In [Empty states and retries](http://localhost:3000/design-system#s-states), select Empty and Replay loading. Try No matches and Clear filters. Select Error, enable Fail retry and choose Try again. Turn Fail retry off and retry to see the content appear. The gallery simulates a 1.2-second response locally.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/invoices.spec.ts tests/e2e/clients.spec.ts tests/e2e/client-detail.spec.ts`

**Proposed commit**

```text
Polish empty and error panel transitions

Align status icons, retry feedback and panel motion.
```

<a id="s4"></a>

### Stage 4 — Buttons, loaders and action feedback

**Goal** — Give buttons consistent feedback from press through completion.

**Shared components** — `ActionButton`, `ActionResultIcon`, `CopyButton`, `ActionIcon`, `ActionLabel`, `ActionMenuTrigger` and `DangerTitle` in `app/components/`. Gallery examples live in `app/components/design-system/Actions.vue` and `app/pages/design-system.vue`.

**Scope** — Record, client, bank and profile saves, invoice actions, attachment buttons, filing, Telegram settings and debug reminders. Row indicators follow the existing client archive/restore, invoice duplicate and bank default requests by ID. The warning becomes static while a destructive confirmation is busy. Success appears once on the button, in a toast or in the existing result area. Attachment row transitions remain in S7, declaration step transitions in S8 and dialog entrances and exits in S10.

- [x] S4.1 Add interactive examples for hover, press, focus and busy states. Reserve both label widths and crossfade the leading icon to the ring after 150 ms.
- [x] S4.2 Apply the pattern to saves, confirmations, invoice actions, attachments, filing and Telegram tests. Use a single confirmation on success.
- [x] S4.3 Show progress beside the affected row when an existing action continues after its menu closes. Keep neighboring actions still. Coordinate destructive prompts with S10.
- [x] S4.3a Give `ActionButton` shared action presets, a click event, a loading prop and an explicit success counter. Use the delayed ring for slow requests and draw the result once on success. Set the default drawing time to 540 ms in Timings.
- [x] S4.3b Use the trash toast for disappearing rows and dialogs. Start synchronous Cancel and Download feedback without delaying dismissal or navigation. Keep downloaded file completion outside the UI because browser saves have no completion callback.
- [ ] S4.4 **Verify** — Compare text, icon-only and destructive buttons for immediate and delayed responses. Check for width changes, clipped labels, flashing loaders and duplicate feedback.

**Manual review** — In [Buttons](http://localhost:3000/design-system#s-buttons), compare 50 ms, 1.2 s and Failure. Try Save record, Send test, Delete draft and the icon-only removal. Open either sample row menu and choose Duplicate. In [Overlays](http://localhost:3000/design-system#s-overlays), open Delete record and confirm to see the warning hand off to the ring and success toast. These samples are local and send no messages.

`pnpm test:e2e tests/e2e/design-system.spec.ts tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/invoice-payment.spec.ts tests/e2e/settings.spec.ts tests/e2e/entry.spec.ts`

**Proposed commit**

```text
Unify button motion and status icons

Keep labels stable as actions move between visual states.
```

<a id="s5"></a>

### Stage 5 — Page transitions and navigation progress

**Goal** — Make leaving one page and entering the next feel continuous on both fast and slow routes.

**Browser finding.** During 1.2-second requests, Help stayed visible after selecting Clients, and Clients stayed visible after selecting Invoices. Neither destination displayed a skeleton or busy indicator during the sampled wait. A direct visit to Filed declarations also had no visible page content or skeleton during the sampled wait.

**Code finding** [inferred] Workspace children already fade up 8 px over 220 ms on mount. This entrance leaves no visible feedback during the wait for a new page.

**Files** — `app/app.vue`, `app/layouts/default.vue`, `app/assets/css/workspace.css:264–276`, `app/pages/index.vue:22–25`, `app/pages/declarations.vue:20–22`, `app/pages/ledger.vue:88–90,145–157`, `app/pages/analytics.vue:35`, `app/pages/invoices/[id]/print.vue`.

- [x] S5.1 Acknowledge navigation immediately. After roughly 150 ms use thin route progress while the previous page remains visible, or centered blocks when the destination has an empty loading surface. Avoid showing both.
- [x] S5.2 Use the existing navigation and loading states to display a placeholder in the workspace or a pending Ledger record panel when available. Keep route and data timing unchanged.
- [x] S5.3 Replace the generic mount animation with one shared transition for the outgoing and incoming page content. Fade the old content as the next page becomes ready, then reveal the new content with a short fade and small vertical movement. Avoid a blank frame, double entrance or extra wait before navigation.
- [x] S5.4 Keep the rail, toolbar and dock stationary. Preserve back/forward scroll and focus. Skip page motion for query-only filter changes, print routes and reduced motion.
- [x] S5.5 Add a replayable page transition example and separate entry and exit timings to the design system. Use the same transition styles as real route changes.
- [ ] S5.6 **Verify** — Compare the preview with Home → Ledger, Clients → client details and Back. Check first load, immediate navigation, slow data, interrupted navigation and rapid reversals. Only the active page can receive input.

`pnpm test:e2e tests/e2e/shell.spec.ts tests/e2e/help.spec.ts tests/e2e/ledger.spec.ts tests/e2e/invoices.spec.ts`

**Proposed commit**

```text
Smooth page transitions and navigation progress

Acknowledge slow routes while keeping the workspace stable.
```

<a id="s6"></a>

### Stage 6 — Skeletons and first-load layout

**Goal** — Reserve space for real content and avoid jumps on mobile.

**Browser finding.** At 390 px wide, the Ledger list placeholder started at y = 793 px. The first loaded record started at y = 467 px in the single-currency fixture. The placeholder layout stacked four large tiles in a single column. The real metrics used a compact two-column grid with a full-width final tile.

**Files** — `app/pages/ledger.vue:189–211`, `app/assets/css/workspace.css:394–399,531–559`, `app/pages/analytics.vue:78–86`, `app/pages/index.vue:67–80,104–166`, `app/components/profile/TelegramNotifications.vue:166–173`, `app/assets/css/main.css:216–223`.

- [x] S6.1 Reuse the real metric grid, desktop table columns and mobile card layouts in initial list placeholders.
- [x] S6.2 Cover Home, Analytics, Filed declarations and Assistant verification with section-sized placeholders.
- [x] S6.3 Cover client details, invoice details and editor, Settings and Telegram with realistic header, document and form placeholders.
- [x] S6.4 Hide decorative skeletons from assistive technology and provide one accessible status per loading region. Use the data blocks only where no meaningful skeleton fits.
- [ ] S6.5 **Verify** — Confirm that the first list item appears near the start of its placeholder on mobile and desktop. Check one and two currencies, short and long lists, dark mode and reduced motion. Skip a placeholder flash on immediate responses. Coordinate with S5 so route progress and skeletons do not compete.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/shell.spec.ts tests/e2e/analytics.spec.ts tests/e2e/client-detail.spec.ts tests/e2e/invoices.spec.ts tests/e2e/settings.spec.ts`

**Proposed commit**

```text
Match skeletons to responsive layouts

Reserve space for real content and avoid jumps on mobile.
```

<a id="s7"></a>

### Stage 7 — Attachment rows, upload indicators and previews

**Goal** — Make file actions and preview loading easy to follow while keeping the sheet stable.

**Code finding** [inferred] Upload and delete spinners already exist. Images and PDFs can leave the preview area blank while loading.

**Files** — `app/components/AttachmentDropzone.vue`, `app/components/record/AttachmentManager.vue`, `app/components/record/AttachmentPreviewSheet.vue`, `app/components/record/Form.vue`, `app/components/design-system/Files.vue`.

- [x] S7.1 Animate the entrance and collapse of file rows when the displayed attachment list changes. Keep filenames, counts and neighboring controls aligned.
- [x] S7.2 Use the button ring for pending uploads and removals. Keep one indicator per operation.
- [x] S7.3 Reserve space for images and PDFs. Fade from a placeholder to the preview when ready. Keep sheet controls visible and style existing error messages consistently.
- [x] S7.3a Share the drag highlight, drop target and file picker across both record dialogs. Queue new record attachments until save and upload existing record attachments immediately.
- [ ] **Verify after review** — Try dropping several files, dragging away, adding files by keyboard, removing a selection, and exceeding the file count or size limit. Compare the dialogs with the [local file preview](http://localhost:3000/design-system#s-sheets).
- [ ] S7.4 **Verify** — Preview short and long filenames, pending actions, row changes and slow images or PDFs. Check that the sheet stays stable and controls remain reachable.

`pnpm test:e2e tests/e2e/entry.spec.ts tests/e2e/ledger.spec.ts`

**Proposed commit**

```text
Smooth attachment and preview transitions

Keep file actions steady as rows and previews appear.
```

<a id="s8"></a>

### Stage 8 — Declaration Assistant step transitions

**Goal** — Keep the next instructions visible after long verification lists.

**Browser finding.** With ten verified fixture records at 390 × 844, choosing Use verified values left the next heading about 492 px above the viewport. Focus landed on the document body. The opening instructions were easy to miss.

**Files** — `app/pages/declaration-assistant.vue:80–113,223–278,402–489`, `app/components/DeclarationHero.vue`, `app/components/DeclarationEntryValues.vue`.

- [x] S8.1 Keep the hero stable, advance the step indicator and checkmarks, and give each section a short entrance.
- [x] S8.2 Move focus to the new heading and bring it into view on forward and backward navigation. Pair verification blocks with a status message, use the button ring during submission and draw the success check only after confirmation.
- [x] S8.3 Transition existing discrepancy warnings and locked step indicators in place. Keep totals and instructions legible throughout the change.
- [ ] S8.4 **Verify** — Preview forward, back, retry and completion with a long record list. Check that the new heading stays visible, the hero stays still and reduced motion is immediate.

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

- [x] S9.1 Keep history visible during calendar refreshes. Update filtered and paginated lists as a group without staggering rows.
- [x] S9.2 Reveal added rows, highlight edits and status changes, and collapse removed rows after confirmation in tables and cards. Keep the numbers within each row static.
- [x] S9.3 Animate invoice line insertion and removal. Keep the active field and row focus outline visible as surrounding rows move.
- [ ] S9.4 **Verify** — Confirm that calendar refreshes keep history in place, an edit leaves neighboring rows stable, and removing the final row reveals the appropriate empty state. Test both table and card layouts with a page of 50 records. Coordinate with stage 1.

`pnpm test:e2e tests/e2e/ledger.spec.ts tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/shell.spec.ts tests/e2e/settings.spec.ts`

**Proposed commit**

```text
Animate changes to individual list items

Preserve context when lists refresh or individual rows change.
```

<a id="s10"></a>

### Stage 10 — Modals, drawers and nested overlays

**Goal** — Refine opening and closing motion for every dialog and drawer, including transitions between related panels.

**Browser finding.** Record details and its backdrop already animate in over 300 ms and out over 180 ms. Choosing Edit mounted the incoming and outgoing panels and both backdrops at the same time. Reduced motion disabled the tested Add record animation.

**Files** — `app/assets/css/controls.css:170–272`, `app/pages/ledger.vue:119–132`, `app/components/record/ViewDialog.vue`, `app/components/record/CreateDialog.vue`, `app/components/AppBottomNav.vue`, `tests/e2e/design-system.spec.ts:77–101`.

- [x] S10.1 Refine standalone modal entrance and dismissal using separate easing, distance, scale and opacity for each direction. Start with the current 300 ms entrance and 180 ms exit. Coordinate backdrop dimming and blur with the panel, and let a quick dismissal reverse smoothly.
- [x] S10.2 Keep outgoing content populated through dismissal and stabilize panels as validation messages appear. Use one alert loop in destructive confirmation dialogs and keep menu and table actions static.
- [x] S10.3 Return focus from nested attachment previews. Preserve the edge direction of More and Preview.
- [x] S10.4 Coordinate View → Edit and View → Delete under one continuous backdrop. Keep a single panel responsible for focus and interaction.
- [x] S10.5 Tune the shared Reka slot styles through the design system. Apply the same opening and closing behavior to records, clients, bank accounts, invoice confirmations and settings. Preview side drawers and bottom sheets separately.
- [ ] S10.6 **Verify** — Compare the gallery and app on open, Escape, backdrop click, Cancel, save and rapid reopen. Check for abrupt disappearance, empty exit frames, double dimming, lost focus, phone keyboard interference and movement under reduced motion.

`pnpm test:e2e tests/e2e/design-system.spec.ts tests/e2e/ledger.spec.ts tests/e2e/shell.spec.ts`

**Proposed commit**

```text
Coordinate dialog and drawer transitions

Refine opening and dismissal while keeping one backdrop and focus owner.
```

<a id="s10a"></a>

### Stage 10A — Dropdown morphing, selects, menus and popovers

**Goal** — Make the menu appear to grow from its trigger and collapse back toward it. Keep the selected option and the trigger visually connected.

**Current behavior** — S0 gives these surfaces a shared 150 ms fade and scale. The Ledger month and year selectors are available in [Dropdowns and menus](http://localhost:3000/design-system#s-menus). The trigger and popup still animate separately.

**Files** — `app/assets/css/main.css`, `app/assets/css/controls.css`, `app/components/design-system/Controls.vue`, `app/components/design-system/Tools.vue`, `app/components/ledger/MonthFilter.vue`, `app/components/DataPagination.vue`, `app/components/ledger/Table.vue`, `app/components/DatePicker.vue`, `app/components/FilingCalendar.vue`.

- [x] S10A.1 Start with the actual Ledger year and month selectors in the gallery. Animate the popup outline from the trigger bounds to the positioned surface, including corner radius and opacity. Reverse on dismissal. Keep text and icons at their natural proportions.
- [x] S10A.2 Synchronize the trigger highlight, chevron rotation, selected value and checkmark. Preserve the selected option during exit and keep the triggering control stable.
- [x] S10A.3 Use the resolved placement for menus opening above, below or beside the trigger. Cover item-aligned selects, row actions, nested submenus, page-size controls and calendar popovers. Keep positioning, scrolling and keyboard navigation under Reka's control.
- [x] S10A.4 Expose independent open and close timings in the gallery. Apply the shared styles through public slots and states across the app. Use a short anchored fade when the trigger disappears or geometry is unavailable, and immediate state changes for reduced motion.
- [ ] S10A.5 **Verify** — Compare the gallery with Ledger, Clients, Invoices and Settings. Check mouse, touch, arrow keys, Enter, Escape, outside click, rapid reopen, long lists and viewport edges. Confirm no clipped text, jumping anchors, lost focus or delay in applying the selection.

`pnpm test:e2e tests/e2e/design-system.spec.ts tests/e2e/ledger.spec.ts tests/e2e/clients.spec.ts tests/e2e/invoices.spec.ts tests/e2e/settings.spec.ts`

**Proposed commit**

```text
Animate dropdowns from their triggers

Keep selection and dismissal consistent across menus and popovers.
```

<a id="s11"></a>

### Stage 11 — Tabs, segmented controls and navigation

**Goal** — Make selection changes clear while preserving draft input.

**Code finding** [inferred] The appearance toggle has a moving indicator, and the desktop rail already transitions. Settings tabs and the narrow invoice Form/Preview control change panel content abruptly. The mobile dock primarily changes color. Menus, selects and popovers already have short entrance and exit styles.

**Files** — `app/pages/settings.vue:137–145,272–275`, `app/components/invoice/Editor.vue:222–250`, `app/components/AppearanceToggle.vue`, `app/components/AppBottomNav.vue`, `app/assets/css/workspace.css:116–167,497–531`, `app/assets/css/controls.css:273–285`.

- [x] S11.1 Use the appearance selector as a reference for tab and segmented-control indicators, including analytics.
- [x] S11.2 Fade Settings panels and narrow invoice Form/Preview views without losing draft state.
- [x] S11.3 Add mobile dock press and selection feedback, maintain keyboard focus, and reflect calendar state through its chevron and refresh cue.
- [x] S11.3a Draw only the newly selected theme icon once in the initiating Appearance toggle. Use `line-md:computer` for System, `line-md:sunny` for Light and `line-md:moon-simple` for Dark. Adjust the common timing scale with **Theme icon drawing** in Timings.
- [ ] S11.3b **Verify after review** — In [Switches and toggles](http://localhost:3000/design-system#s-switches), switch themes quickly, reselect the active option and try keyboard selection. Check that the sidebar mirrors the selection without replaying the drawing. Check the collapsed sidebar, mobile More drawer, initial load and reduced motion.
- [ ] S11.4 **Verify** — Confirm that switching tabs never loses draft input, the active destination remains clear through More, and rapid tab changes do not leave stacked panels or stale selections.

`pnpm test:e2e tests/e2e/settings.spec.ts tests/e2e/invoices.spec.ts tests/e2e/shell.spec.ts tests/e2e/analytics.spec.ts`

**Proposed commit**

```text
Smooth tab and navigation changes

Make selection changes clear while preserving draft input.
```

<a id="s12"></a>

### Stage 12 — Copy buttons, alerts and notifications

**Goal** — Make copy confirmations, inline alerts and toasts easy to notice without competing for attention.

**Code finding** [inferred] Several copy controls switch directly from a copy icon to a checkmark. The declaration entry fields also show failure feedback.

**Files** — `app/components/StatusIcon.vue`, `app/lib/statusToast.ts`, `app/pages/declaration-assistant.vue`, `app/components/DeclarationEntryValues.vue`, `app/components/CopyButton.vue`, `app/composables/useCopy.ts`, `app/components/StatCard.vue`, `app/app.vue`.

- [x] S12.1 Use the shared Copy button to show an immediate check after the clipboard accepts the value. Skip the loader. Keep the hit area and text alignment fixed.
- [x] S12.2 Restore the idle icon after 800 ms. Restart that interval on repeated success, including in the detached declaration window. Give existing failure messages a short entrance.
- [x] S12.3 Transition inline alerts near their controls. Use `showSuccessToast` for generic success notifications. Preserve Sonner motion and avoid duplicating a control’s confirmation.
- [ ] S12.4 **Verify** — Preview repeated confirmations, error messages and stacked notifications. Check icon alignment, readable timing and unobstructed actions on the page and in the detached view.

`pnpm test:e2e tests/e2e/declaration-assistant.spec.ts tests/e2e/shell.spec.ts tests/e2e/analytics.spec.ts`

**Proposed commit**

```text
Animate copy feedback and notifications

Keep inline confirmations and toasts clear and consistent.
```

<a id="s13"></a>

### Stage 13 — Analytics, totals and hero artwork

**Goal** — Keep chart selections and financial values easy to follow.

**Code finding** [inferred] Threshold widths and monthly bar heights already transition. Switching FX currency replaces the plotted series, axis labels and selected detail immediately. Monthly bars respond to hover and click, while FX points also respond to focus. The hero already has a 700 ms illustration entrance and a 12-second mesh cycle.

**Files** — `app/components/ChartTransition.vue`, `app/components/analytics/YearSummary.vue`, `app/components/analytics/MonthlyTurnoverChart.vue`, `app/components/analytics/FxRateTrendCard.vue`, `app/components/analytics/ThresholdProgressCard.vue`, `app/components/FinancialHero.vue`, `app/components/OverviewMesh.vue`.

- [x] S13.1 Crossfade chart series and labels together during FX currency and range changes. Keep tooltip tracking immediate.
- [x] S13.2 Coordinate hover, focus and selected highlights with the existing monthly detail panel. Keep tooltip text sharp and aligned with the selected marker during the entrance.
- [x] S13.3 Coordinate the threshold progress and total highlight with the shared NumberFlow updates. Keep the hero mounted.
- [ ] S13.4 **Verify** — Review rapid series changes for overlapping labels, delayed tooltips or a replaying hero. Keep the final figure readable immediately.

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
| Refresh with visible content | Keep layout stable and use one subtle refresh cue |
| Changed period or currency | Reserve space for status text and roll digits when the new value is available |
| Reduced motion | Show meaningful status without travel, shimmer or looping effects |
| Modal closes during a request | Keep outgoing content visible through dismissal |
| Print or detached window | Keep A4 output static and fit feedback to the available space |

## Definition of done

- [ ] All 15 stages, including S10A, have verification notes and reviewed outcomes.
- [ ] All five production icon rollout items are complete. Page, modal and dropdown motion matches the shared design-system previews.
- [ ] Compare the design system with production controls for timing, icon placement, focus visibility, layout shifts and overlay dismissal.
- [ ] Check keyboard and touch, narrow and wide layouts, light and dark themes, reduced motion, immediate and delayed responses, failure and retry.
- [ ] Keep existing application behavior, fixed A4 print output and vendored UI primitives unchanged.
- [ ] Record final lint, typecheck, unit, browser and production build results, including any checks that could not run.
