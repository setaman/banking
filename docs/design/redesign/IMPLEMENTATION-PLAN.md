# Implementation plan: BanKing Vivid redesign (revised for DESIGN-SYSTEM v2.2)

This plan replaces the earlier one. It follows the final spec (`/home/user/banking/docs/design/redesign/DESIGN-SYSTEM.md` v2.2), the final prototypes (`/home/user/banking/docs/design/redesign/prototype/*.html`, `pages/*.css`, `banking.css`) and the figure table (`/tmp/claude-0/-home-user-banking/25202cec-f8d4-511a-9a39-cad278bf9011/scratchpad/pages-v1/figures.md`). W01 (tokens in `globals.css`, fonts in `layout.tsx`, primitives in `src/components/ui/*`) is treated as done.

## 0. What changed from the old plan

- **Averages use complete months only (§5.5).** One helper, `src/lib/stats/complete-months.ts`, returns the months it used. It replaces the old "trailing six months including the current one" logic (old W02/W05). The current month, if incomplete, appears only as its own figure ("Nov so far") or as an outlined column.
- **New pure modules:** change indicators (§5.4), shared category grouping (§8.6a), dashboard data builders, insights calculations.
- **Engine fixes** get their own workstreams: sandbox pots, recurring merge, transaction summary, sync `durationMs`/`partial`, assistant Stop/steps/evidence.
- **Pages are rebuilt to §9, not just restyled.** Transactions, Insights, Sandbox, Assistant, Settings and Sync history are new structures.
- **Phone shell:** the tab bar sits in the page flow (sticky, not fixed), plus a More sheet. The Assistant gets a full-height layout through CSS `:has()`, so no `calc()` with guessed heights.
- **Charts are decided one by one (§4).** SVG is used where the spec needs custom marks or label collision; ECharts where tooltips, click-through or crosshairs matter.
- **Styling approach.** Components that the spec names with a `.bk-*` class get that class in `src/styles/bk/*.css`, ported from the prototype CSS and renamed per §13.9. TSX adds Tailwind utilities for layout. This keeps fixed px sizes out of Tailwind arbitrary values, which the lint bans.
- **No test framework is added.** The spec asks for a unit test that the sandbox impacts add up. Instead I propose small `tsx` script checks (`scripts/checks/*.check.ts`) that use the demo data, run through `npm run check:engine`.

## 1. Global conventions

- **Branching:** one integration branch `redesign/vivid`. One branch and one PR per workstream. Within a wave, merge in the order listed.
- **Project state:** only the lead (at the end of each wave) and W31 edit `docs/PROJECT-STATE.md`. Executors report their changed files to the lead.
- **Executor limits:** only `react-specialist` executors edit source (per AGENTS.md). Each task is 5–8 counted files; one-line CSS stubs are not counted.
- **Figures:** where the spec's example numbers and figures.md differ, figures.md wins, because it is computed from `data/db-demo.json`. Examples: regular payments are 1.582,98 € (spec 1.582,48 €). Other includes Entertainment 23,98 € and Healthcare 29,99 € (the spec example swaps the amounts). The change since 30 Jun is +5.389,92 € (spec +4.718,56 €).

### Acceptance blocks (referenced below)

- **A-ENG (engine workstreams):**
  - `npx tsc --noEmit` passes.
  - `npx prettier --check <touched files>` passes.
  - `npx eslint <touched files>` shows no new errors.
  - The workstream's own check passes: `npx --yes tsx scripts/checks/<name>.check.ts`, and `npm run check:engine` stays green.
- **A-UI (UI workstreams):**
  - `npx tsc --noEmit` passes.
  - `npx prettier --check <touched files>` passes.
  - `npm run lint:design -- <touched files>` reports 0 findings. Warn-level design rules count as failures for touched files.
  - `npx eslint <touched files>` shows no new errors.
  - Screenshots: `node qa/redesign/shoot.mjs --route <r> --proto <file> [--state <s>] --tag Wnn`. It shoots 1440×900, 1024×768 and 390×844, each in dark and light, with demo mode on, next to the prototype at the same size.
    - The harness hard-fails on: horizontal overflow; any visible text, including SVG text, under 11px; console errors (this catches ECharts dispose errors).
    - Review by eye: layout, card bottoms aligned per row, no clipped labels. Check figures against figures.md; values that depend on today's date (Nov so far, relative times) may differ.
  - The lead runs `npm run build` at the end of each wave.

## 2. Waves

| Wave | Workstreams (parallel within a wave)                                                                                                                                                                                                                                                                                                                                                                            | Needs                                                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 0    | W01 tokens/fonts/ui primitives (in progress)                                                                                                                                                                                                                                                                                                                                                                    | –                                                       |
| 1    | W02 stats core · W03 chart foundation · W04 assistant engine                                                                                                                                                                                                                                                                                                                                                    | none (they touch no W01 files)                          |
| 2    | W05 style scaffolding + lint + QA harness · W06 engine fixes · W07 dashboard data                                                                                                                                                                                                                                                                                                                               | W01; W06, W07 need W02                                  |
| 3    | W08 insights engine · W09 shared display · W10 shared feedback · W11 shared forms + settings rows · W12 shared data display · W13 app shell · W14 sidebar and sync controls · W15 dashboard mini graphics                                                                                                                                                                                                       | W05; W08 needs W06; W12 merges after W09; W15 needs W03 |
| 4    | W16 dashboard page · W17 dashboard charts · W18 insights page + top cards · W19 insights lower cards · W20 transactions filter bar · W21 transactions page/summary/list · W22 sandbox rules · W23 sandbox page/results · W24 assistant page + composer · W25 assistant messages + evidence · W26 assistant charts · W27 settings page/bank/preferences · W28 settings accounts + AI profiles · W29 sync history | Wave 3 (and W03, W04, W06, W07 as noted)                |
| 5    | W30 polish + lint to error · W31 docs                                                                                                                                                                                                                                                                                                                                                                           | all                                                     |

### Hot-spot files: the only workstream allowed to touch each

| File                                                                                                               | Owner(s), in order                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/globals.css`                                                                                              | W01. Then W05 adds exactly one `@import` line and, only if W01 left them out, the `--color-cat-1..10/other/income` mappings.                      |
| `src/app/layout.tsx`                                                                                               | W01 (fonts), then W13 (shell)                                                                                                                     |
| `eslint.config.mjs`                                                                                                | W05 (warn), then W30 (error)                                                                                                                      |
| `package.json`                                                                                                     | W05 (scripts), then W30 (remove `motion` only if unused)                                                                                          |
| `src/components/ui/*`                                                                                              | W01. Exceptions: W10 may edit `ui/button.tsx` (text / danger-text variants and disabled state, if W01 did not add them); W30 does the final pass. |
| `src/styles/bk/index.css`                                                                                          | W05                                                                                                                                               |
| `src/lib/format.ts`, `src/lib/stats/calculations.ts`, `src/lib/stats/category-colors.ts`                           | W02                                                                                                                                               |
| `src/lib/stats/categories.ts`, `sandbox-projector.ts`, `transaction-summary.ts`, `src/lib/banking/{types,sync}.ts` | W06                                                                                                                                               |
| `src/actions/stats.actions.ts`, `src/actions/accounts.actions.ts`                                                  | W07                                                                                                                                               |
| `src/lib/chart-theme.ts`                                                                                           | W03                                                                                                                                               |
| `src/app/api/chat/route.ts`, `src/hooks/use-chat-persistence.ts`                                                   | W04                                                                                                                                               |
| `src/app/(dashboard)/assistant/page.tsx`                                                                           | W24                                                                                                                                               |
| `src/app/transactions/page.tsx`                                                                                    | W21                                                                                                                                               |
| `src/app/page.tsx`                                                                                                 | W16                                                                                                                                               |
| `src/hooks/use-scenarios.ts`                                                                                       | W22                                                                                                                                               |
| `src/lib/ai/visualization-mapper.ts`                                                                               | W26                                                                                                                                               |
| Docs (`AGENTS.md`, `docs/*`, `README.md`, `.claude/agents/designer-high.md`)                                       | W31                                                                                                                                               |

## 3. Behaviours that must not break

| Behaviour                                                                                                                                                                                                      | Implemented / kept by                                                                                   | Re-checked by                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Click a month on income vs expenses opens `/transactions?dateFrom=YYYY-MM-01&dateTo=YYYY-MM-<last>` (today at `income-expenses-chart.tsx:35-46`)                                                               | W17                                                                                                     | W21 (the period chip shows the range), W30                                              |
| Transactions URL params `search, categories, accounts, minAmount, maxAmount, dateFrom, dateTo, sort, dir, page`: no new params; any filter change resets `page`; Back/Forward work; `<Suspense>` boundary kept | W21 (owner), W20 (writes only through `onChange`)                                                       | W30                                                                                     |
| Assistant persistence (`use-chat-persistence.ts`): restore after hydration via `setMessages`; `MAX_PERSISTED_MESSAGES` < route `MAX_MESSAGES` (50); tool evidence and the new `stopped` flag survive reload    | W04                                                                                                     | W24, W25, W30                                                                           |
| Assistant viewport height after the shell change: only the thread scrolls; composer always visible; on phone the tab bar is a static last row                                                                  | W13 (shell `:has()` rule), W24 (removes `calc(100dvh - 8rem - 3.5rem)` at `assistant/page.tsx:483-484`) | W30 at 1440/1024/390 with a long thread                                                 |
| Follow-up message after a stopped answer is accepted (route part allowlist at `route.ts:555-568`)                                                                                                              | W04                                                                                                     | W24                                                                                     |
| Sync error details flow: `SyncButton` opens `SyncErrorDetails`; Settings failed callout; Sync history error rows                                                                                               | W14                                                                                                     | W27, W29, W30                                                                           |
| ECharts dispose guards (pattern at `bar-chart-view.tsx:28-40`, `comparison-chart.tsx:340-350`)                                                                                                                 | W03 (`ThemedChart`)                                                                                     | W17, W18, W23, W26 (rapid period/route changes, StrictMode dev, no console errors), W30 |
| Demo mode toggle: sidebar switch and Settings › Preferences stay in step (both read `DemoContext`); syncing pauses while on                                                                                    | W14                                                                                                     | W13 (More sheet links to `/settings#preferences`), W27, W30                             |
| Theme toggle (switch in sidebar, segmented control in Preferences)                                                                                                                                             | W14, W27                                                                                                | W30                                                                                     |
| Category colours identical on every surface                                                                                                                                                                    | W02 (`category-colors.ts`), W03 (palette)                                                               | W17, W19, W21, W26                                                                      |
| Dashboard date range and session persistence (`use-date-range.ts`)                                                                                                                                             | W16                                                                                                     | W30                                                                                     |

## 4. Chart technology decisions

| Graphic                                                                                             | Tech                         | Reason                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero sparkline, stat sparklines, savings-rate columns, ratio bar, average columns (§7.4–7.6a, §8.6) | SVG React (W15)              | Small, no interaction, CSS motion (draw/rise)                                                                                                                                                      |
| Money flow (single-level fan from Income)                                                           | **SVG** (W17)                | §8.6 needs a 14px label collision pass, 136px reserved labels, Saved label and fade-in. ECharts Sankey labels cannot be collision-managed. Geometry is trivial (one source). `<title>` per ribbon. |
| Phone stacked bar (< 520px card width)                                                              | HTML/SVG (W17)               | §8.6                                                                                                                                                                                               |
| Spending donut + legend                                                                             | SVG (W17)                    | Fixed 160px, sweep animation, no tooltip needed                                                                                                                                                    |
| Balance history                                                                                     | ECharts (W17)                | Axis tooltip/crosshair. End labels drawn as `graphic` elements positioned by `label-collision.ts`; the §8.6 domain rule comes from `scales.ts`.                                                    |
| Income vs expenses                                                                                  | ECharts (W17)                | Click-a-month, tooltip                                                                                                                                                                             |
| Insights projection                                                                                 | ECharts (W18)                | Per-year hover tooltip, band                                                                                                                                                                       |
| Insights deviation, weekday, last 30 days (broken column, income lane)                              | SVG (W19)                    | Custom marks (§7.50–7.52). True values in `<title>` and `aria-label`.                                                                                                                              |
| Zone meter, you-vs-guideline, composition bar, comparison bars, run strip                           | HTML/CSS                     | §7.31, §7.49, §7.53, §7.54, §7.56                                                                                                                                                                  |
| Sandbox 10-year projection                                                                          | ECharts (W23)                | Crosshair tooltip with signed difference, 121 points, event hairlines as `markLine`, collision-managed end labels                                                                                  |
| Assistant inline charts                                                                             | ECharts via the mapper (W26) | Tooltips. A `pie` spec renders as a static category bar (§8.8: no pie outside the spending panel).                                                                                                 |

**Rule for all charts:** draw at the measured pixel size with `useMeasuredSize` and never scale through `viewBox`. All chart text is 11px or larger.

## 5. Workstreams

### Wave 1

**W02 Stats core (engine)**

- **Goal:** complete-months helper, change indicators, category grouping, category colour binding, de-DE formatting, and complete months inside every existing average.
- **Files:**
  - Create `src/lib/stats/complete-months.ts`:
    - `getCompleteMonths(txs, { today?, endMonth?, max = 6 }) → { months: string[] ("2026-06"…), count, spanLabel: "Jun to Oct 2026", countLabel: "5-month avg", current: { month, label: "Nov so far" } | null }`
    - `getCompleteMonthsInRange(txs, from, to)`, capped at 12.
    - Coverage starts at the earliest booking date. A month is complete only if coverage started on or before its first day and its last day is before today.
  - Create `src/lib/stats/change-indicator.ts`:
    - `computeChange({ current, previous, kind: "amount" | "rate", goodWhen: "up" | "down", vsLabel }) → { text, mode: "pct" | "abs" | "pp" | "flat", direction, tone: "positive" | "negative" | "muted" } | null`
    - Follows the §5.4 table exactly: absolute € when |previous| < 100 €, the sign flipped, or the change is beyond ±999 %; `pp` for rates; `±0,0 %` when |change| < 0,05; null without previous data.
    - `vsLabel` is "vs Oct" or "vs 2025" for calendar periods, otherwise "vs previous period".
  - Create `src/lib/stats/category-groups.ts`:
    - `groupCategories(spendByCategory) → { total, groups: { key, label, amount, share, percent, members: Category[], includes: { category, amount }[] }[] }`
    - §8.6a: below 2 % folds into Other, at most 10 groups, sorted descending, Other last.
    - Plus `spendByCategory(txs)`: debits, without Income and internal transfers.
  - Create `src/lib/stats/category-colors.ts`:
    - Category → slot (§3.8), `categoryColorVar(c)` returning `"var(--bk-cat-N)"`, and `categoryBgClass(c)` returning full literal `bg-cat-N` strings so Tailwind scans them.
    - No hex values here.
  - Modify `src/lib/format.ts`:
    - `formatPercent` → `"25,7 %"`; add `formatPp`, `formatDate` ("28 Nov 2026"), `formatDayMonth` ("28 Nov"), `formatApproxEuro` ("~37.877 €"), `splitMoney` (integer and `,cc €` parts for `.bk-frac`), `formatDurationMs` ("4,1 s").
    - Use U+2212 for minus and NBSP before `%`, `€` and `pp`.
  - Modify `src/lib/stats/calculations.ts`:
    - `calculateMonthlyAverages`, `selectProjectionWindow`, `calculateBalancePrediction`, `calculateEmergencyFund`, `calculateExpenseVolatility` and `calculateBudgetSplit` all use complete months.
    - Each result adds `monthsUsed` and `monthCount`; fewer than 3 months means insufficient.
    - Signatures stay source-compatible: an optional `today` parameter, computed internally by default. This keeps the AI tools, insights, sandbox and stats callers compiling.
    - Formatted fields use the new `formatPercent`.
  - Create `scripts/checks/fixture.ts`: loads `data/db-demo.json` (falls back to `src/lib/db/seed.ts`), applies `excludeInternal`, sets `TODAY = 2026-11-28`.
  - Create `scripts/checks/stats-core.check.ts`.
- **From the spec:** §5.3–5.5, §8.6a, §8.7, §13.2; prototype `dashboard.html:234-275` (completeAvg, groupCategories).
- **Acceptance:** A-ENG. The check asserts:
  - months Jun–Oct; averages 4.126,48 / 2.986,58 / +1.139,90 €;
  - Nov indicators +1,3 % / −0,5 % / +6,8 % / +1,3 pp / −1,3 pp;
  - the §5.4 edge rows (previous 50 €, sign flip, 1.500 %, < 0,05);
  - Nov groups: Rent 950,00 … Other 300,29 € (includes Entertainment 23,98 €, Healthcare 29,99 €, listed last);
  - `formatPercent(25.7) === "25,7 %"`.

**W03 Chart foundation (infra)**

- **Goal:** one palette module and one ECharts wrapper with dispose guards; measured-size SVG helpers; scales and collision helpers.
- **Files:**
  - Create `src/lib/chart-theme.ts`:
    - `ChartPalette` with the §3.7–3.10 tokens and categories, using W02 slots; `getPalette(isDark)`, `getCategoryColor`.
    - Builders `baseOption`, `axisStyle`, `gridStyle`, `tooltipStyle`, `legendStyle` (§8.1–8.5), plus `monetaryTooltipFormatter` and the `useChartTheme()` hook.
    - Top comment cross-references the CSS tokens. This is the only TS file allowed to contain colour literals.
  - Create `src/components/charts/themed-chart.tsx`:
    - Props: `buildOption(palette, size)`, `onEvents`, `ariaLabel`, `minHeight`.
    - SVG renderer, `notMerge`, `lazyUpdate`; rebuilds on theme or size change.
    - Dispose guard copied from `bar-chart-view.tsx:28-40`.
  - Create `src/components/charts/use-measured-size.ts`: ResizeObserver; returns null until measured.
  - Create `src/components/charts/svg.tsx`:
    - `<MeasuredSvg>` render-prop at real pixel size.
    - `ChartText` (`.bk-chart-text`, 11px).
    - `barPath` and `avgLine`, ported from `dashboard.html:292`.
  - Create `src/lib/charts/scales.ts`:
    - `niceStep` (from `dashboard.html:302`).
    - `balanceDomain` (§8.6: step in 1/2/2,5/5 × 10ⁿ, min − 5 % of range, zero only near zero).
    - `zeroDomain(max, headroom)`, `compactEuro` ("25k"), `thinLabels(slotPx, minGap, keepLast)`.
  - Create `src/lib/charts/label-collision.ts`: `resolveCollisions(items, minGap = 14, bounds)` pushes labels apart around their mean and flags a leader line when a label moved more than 3px.
  - Create `src/components/charts/chart-legend.tsx`: 8px dot + 11px label; a value-legend variant ("Total 24.198 €").
  - Create `src/styles/bk/charts.css`: `.bk-chart-text`, `.bk-chart-fill` (min 220px, 200px on phone), legend.
- **Acceptance:** A-ENG plus tsc. `getPalette(true).income === "#34D399"`. Manual test of the scales: balance 18.808–24.198 € gives domain 5k–25k as in §8.6. _(Note for the executor: by the §8.6 rule as written — step 2.500 for a 5.390 € range, floor of min − 5 % — the domain comes out near 17.500–25.000 €, not 5k–25k. Check the rule against the prototype's `drawBalance` before using this as the pass condition.)_

**W04 Assistant engine**

- **Goal:** Stop (abort), data for the step list, evidence counts, retry-after, prose rules, persistence of the stopped flag.
- **Files:**
  - Modify `src/app/api/chat/route.ts`:
    - Pass `abortSignal: req.signal` to `streamText`. An abort ends the stream quietly: not mapped to a provider error, not logged as a failure.
    - Confirm `retryAfterSeconds` reaches the client on every error path.
    - **Do not add `data-*` parts.** The allowlist at 555-568 would reject the next request. Steps are derived on the client.
  - Create `src/lib/ai/tool-steps.ts`: `deriveSteps(parts, firstSeenAt) → { id, label, detail, filtersLine, status, elapsedSec }[]`, with a label/detail map per tool and a "Thinking…" row before any part arrives.
  - Modify `src/lib/ai/parse-tool-evidence.ts`: summary line ("Searched your transactions: 14 found, 1 to 28 Nov 2026" or "2 lookups in your transactions"), filters line, shown/total counts, truncation note text.
  - Modify `src/lib/ai/tools/search-transactions.ts`: return `totalMatched`, `returned` and the applied filters.
  - Modify `src/lib/ai/system-prompt.ts`: prose amounts unsigned; dates "28 Nov 2026"; averages over complete months with the span named; no headings.
  - Modify `src/hooks/use-chat-persistence.ts`: persist message `metadata` (`createdAt`, `stopped`, `interrupted`, step first-seen times). Old blobs without metadata must restore.
- **From the spec:** §7.26, §7.37, §7.46, §9.5, §13.7.
- **Acceptance:** A-ENG. Manually: abort a request mid-stream and see a clean end; send a follow-up after the abort and get 200, not 400; reload and the conversation restores with its evidence.

### Wave 2

**W05 Style scaffolding, lint, QA harness (infra)**

- **Files:**
  - Modify `src/app/globals.css`: one line, `@import "../styles/bk/index.css" layer(components);`, plus the `--color-cat-*` mappings if W01 omitted them.
  - Create `src/styles/bk/index.css`: imports every area file.
  - Create the area stubs (one header comment each, owned by the named workstream): `shell.css` (W13), `components.css` (W09), `feedback.css` (W10), `forms.css` (W11), `data.css` (W12), `mini-charts.css` (W15), `dashboard.css` (W16), `dashboard-charts.css` (W17), `insights.css` (W18), `insights-charts.css` (W19), `transactions-filters.css` (W20), `transactions.css` (W21), `sandbox-rules.css` (W22), `sandbox.css` (W23), `assistant.css` (W24), `assistant-messages.css` (W25), `settings.css` (W27), `settings-entities.css` (W28), `sync-history.css` (W29). `charts.css` already comes from W03.
  - Modify `eslint.config.mjs`: a warn-level `no-restricted-syntax` block for `src/**/*.{ts,tsx}`, ignoring `src/lib/chart-theme.ts`, with selectors on `className` literals, template elements, and string arguments of `cn`/`cva`/`clsx` calls:
    - raw palette classes, including `-white/` and `-black/` opacity;
    - arbitrary values `(text|rounded|shadow|p|m|w|h|gap|space|inset|top|left|right|bottom|leading|tracking)-\[`;
    - banned mannerisms: `backdrop-blur|bg-gradient|bg-linear|glass-|text-glow|uppercase|tracking-wid|hover:scale|animate-(pulse|bounce|ping)`;
    - colour literals `#hex|rgb(|hsl(|oklch(` anywhere;
    - inline `style` colour properties whose value is a colour literal (`var(--bk-*)` stays allowed).
    - Also `no-restricted-imports` warn for `motion/react`.
  - Modify `package.json` scripts:
    - `"lint:design": "node scripts/check-design.mjs"`
    - `"check:engine": "for f in scripts/checks/*.check.ts; do npx --yes tsx \"$f\" || exit 1; done"`
  - Create `scripts/check-design.mjs`:
    - Runs ESLint through its Node API and keeps only the design rules (`no-restricted-syntax`, `no-restricted-imports`), so the ~35 existing `no-explicit-any` issues don't get in the way. Optional file arguments.
    - Scans `src/styles/bk/**/*.css`: no colour literals (only `transparent`, `currentColor`, `white` keywords); `font-size` must be a `var()` or on the allowlist 11/12/13/13.5/14/15/17/20/24/28/36/56px or 0.72em/0.57em (see risk R5).
  - Create `qa/redesign/shoot.mjs` (gitignored `qa/`): `npx playwright` chromium; sets theme through localStorage; turns demo mode on through the sidebar switch; runs the checks listed in A-UI; writes `qa/redesign/out/<tag>/`.
- **Acceptance:** tsc; `npm run build` passes with the empty stubs; `npm run lint:design` reports the existing violations as findings (expected); the harness runs against `/sync-history`.

**W06 Engine fixes (engine)**

- **Files:**
  - Modify `src/lib/stats/categories.ts`, `detectRecurring(txs, { kind = "expense" })`:
    - Merge clusters by normalised payee (sum of the clusters' monthly amounts, all transactions kept).
    - Separate income and expense.
    - Sort by monthly amount, largest first.
    - Add fields `monthlyAmount`, `occurrences`, `kind`, `isFixed` (amount spread under 5 %). Existing fields stay.
  - Modify `src/lib/stats/sandbox-projector.ts`:
    - Each investment rule keeps its own pot: the contribution moves from balance to pot, the pot earns `rate / 12`, and only that return changes the total. Delete the whole-balance interest in `computeInterest`.
    - `computeRuleImpacts(rules)`: year-10 total with the rule on minus with it off.
    - One-time rules apply at `targetYear × 12`; milestones at months 12 and 60; 121 monthly points.
    - Baseline mean and σ over complete months (from W02 `selectProjectionWindow`).
  - Modify `src/lib/ai/tools/get-recurring-expenses.ts`: the new group shape, expenses only.
  - Modify `src/lib/stats/transaction-summary.ts`:
    - Adds `incomeCount`, `expenseCount`, `firstDate`, `lastDate`, `netShareOfIncome` (null without income), `categoryGroups` (W02 `groupCategories`).
    - Adds `bookingCountsByCategory` and `bookingCountsByAccount` over all rows, as in prototype `renderPopLists`.
    - Always runs on the whole filtered set.
  - Modify `src/lib/banking/types.ts`: `SyncMetadataSchema` gains optional `durationMs` and `accountErrors?: { accountId, accountName, message }[]`. It is re-used by `src/lib/db/schema.ts`, which needs no change.
  - Modify `src/lib/banking/sync.ts`:
    - Measure `durationMs` on success and error paths.
    - Catch errors per account: write `partial` when at least one account synced and at least one failed, with the error text.
    - The `since` lookup still uses `success` only, so a failed account refetches next time; dedup makes that safe.
  - Create `scripts/checks/sandbox-impacts.check.ts`. This replaces the unit test the spec asks for.
  - Create `scripts/checks/recurring.check.ts`.
- **From the spec:** §9.4 projection model, §13.1, §13.3–13.5.
- **Acceptance:** A-ENG.
  - Impacts check: for the demo, and for random rule sets, the sum of impacts equals the hero difference to within 0,01 €; an investment of 300 €/month at 0 % has impact 0.
  - Recurring check: 11 expense groups, 1.582,98 €/month, largest first, one row per payee; TechCorp only as income.
  - Old sync records still parse.

**W07 Dashboard data (engine)**

- **Files:**
  - Create `src/lib/stats/balance-series.ts`: month-end totals per account and in total, worked backwards from current balances minus later transactions.
  - Create `src/lib/stats/dashboard.ts` (pure builders):
    - `sparkMonths`: six months ending with the selected period's last month, each `{ month, income, expenses, net, savingsRate | null, incomplete }`.
    - `averages`: `{ months, spanLabel, countLabel, income, expenses, net, expenseToIncomeAvg, columns, currentLabel }`. Single month or shorter: up to six complete months ending at the selected month. Two or more calendar months: complete months inside the range, columns capped at 12.
    - `changes` for the 5 stats (W02 `computeChange`).
    - `hero`: `{ total, monthEnds, vsPrevMonthEnd: { amount, pct | null, dateLabel: "31 Oct 2026" }, sinceStart: { amount, dateLabel: "30 Jun 2026" } }`.
    - `categoryGroups`, `transactionCount`, `periodLabel`.
  - Modify `src/actions/stats.actions.ts`: `DashboardStats` gains `sparkMonths`, `averages` (new shape; the old `MonthlyAverages` is removed after W16), `changes`, `hero`, `accounts` (`{ id, name, type, balance }[]`), `categoryGroups`, `transactionCount`. It fetches all transactions once for the windows.
  - Modify `src/actions/accounts.actions.ts`: `getAccountsWithBalances()`.
  - Create `scripts/checks/dashboard.check.ts`.
- **Acceptance:** A-ENG. The check asserts the figures.md rows for balance, month-ends Jun–Nov, Nov stats and indicators, "Jun to Oct 2026 average, Nov so far", "5-month avg 72,4 %", donut total 3.167,05 €, and 57 transactions.

### Wave 3

**W08 Insights engine**

- **Files:**
  - Create `src/lib/stats/insights.ts` with one builder per card, all over complete months except the last-30-days card:
    - projection with likely range per year and confidence flags;
    - budget split with deficit mode;
    - safety net (months, status);
    - recurring summary (expense groups, share of average income, largest share, income note);
    - volatility (σ, per-month deviation, band, months outside);
    - weekday profile (average per day with spending, also without regular payments);
    - last 30 days (median, empty days, biggest day with its bookings, income days);
    - `basis` with the span label and the footer text.
  - Create `src/actions/insights.actions.ts`: `getInsights()` returns serialisable `InsightsData` computed on the server. This replaces the client-side loading in `insights/page.tsx`.
  - Modify `src/lib/ai/tools/{get-emergency-fund,get-expense-volatility,get-budget-split,get-balance-prediction}.ts`: report `monthsUsed` / span.
  - Create `scripts/checks/insights.check.ts`.
- **From the spec:** §9.2, §13.6.
- **Acceptance:** A-ENG. Check: safety net 8,1 months; swing ±278,31 € (9,3 %), Aug +434 €, Sep −324 €; weekend −21,2 %; 50/30/20 split 54/18/28 %; projections ~37.877 / ~65.235 / ~92.592 / ~160.987 € with range 158.215–163.759 €.

**W09 Shared display primitives**

- **Files:** create under `src/components/shared/`:
  - `page-header.tsx`: `PageHeader` (title, description, actions; phone wrap) and `SectionHeading` (title + meta).
  - `panel.tsx`: card, head with title/meta, `fill` variant giving `.bk-card--fill` / `.bk-chart-fill` for equal row heights (§7.3).
  - `money.tsx`: `Money` (format full/signed/whole/approx, `frac` for de-emphasised cents, tone income/net/default/muted) and `ProseMoney` (`.bk-money`, unsigned).
  - `delta.tsx`: renders a W02 `computeChange` result: chevron, sign, muted "vs Oct", reserved 16px line when null.
  - `empty-state.tsx`: page and panel levels; at most one button.
  - `category-marker.tsx`: 8px marker, plus `CategoryIcon` (32px circle, phone rows only).
  - `meter.tsx`: §7.25 meter, plus `CompareRows` (§7.56).
  - `src/styles/bk/components.css`.
- **From the spec:** §5.1–5.2, §7.2, §7.3, §7.6, §7.18, §7.22, §7.25, §7.56; `banking.css`.
- **Acceptance:** A-UI, with a temporary `qa/redesign/fixtures` page rendered inside `/sync-history` locally (not committed) or Storybook-free visual checks in W16.

**W10 Shared feedback**

- **Files:**
  - `src/components/shared/callout.tsx`: tinted callout (§7.36) in negative/warning/info tones (info icon `--bk-info`); actions; dismiss; `retryAfterSeconds` countdown ("Retry in 23 s"); slot for disclosure and log box; role alert or status.
  - `src/components/shared/log-box.tsx`: §7.38 with copy (check icon for 2 s).
  - `src/components/shared/disclosure.tsx`: native `details`; chevron rotates in 150ms.
  - `src/components/shared/loading-ring.tsx`: the one loading-ring class; static under reduced motion.
  - Modify `src/components/ui/button.tsx` (named exception): `text`, `link` and `danger-text` variants; disabled at 0.45 opacity.
  - `src/styles/bk/feedback.css`.
- **Acceptance:** A-UI. The countdown ticks; reduced motion stops the ring.

**W11 Shared forms + settings rows**

- **Files:** under `src/components/shared/`:
  - `amount-field.tsx`: §7.40, de-DE parse and display, `inputmode="decimal"`.
  - `segmented-control.tsx`: §7.12, radiogroup.
  - `menu-button.tsx`: §7.13, over `ui/dropdown-menu`: two-part label, radio items with check, caption, separator, destructive item.
  - `confirm-dialog.tsx`: over `ui/alert-dialog`, §7.14.
  - `settings-section.tsx`: `SettingsSection`, `SettingsPanel`, `SettingsRow` (incl. stack variant), `SettingsNote` (§7.33).
  - `entity-row.tsx`: §7.34 with inline question and inline-form slot; one form open at a time.
  - `src/styles/bk/forms.css`.
- **Acceptance:** A-UI; keyboard: Escape and focus return on the menu and dialog.

**W12 Shared data display** (merge after W09)

- **Files:** under `src/components/shared/`:
  - `category-bar.tsx`: §7.31, from W02 groups; interactive legend (`aria-pressed`, dims others to 25 %) or static; Other note; phone one-column list.
  - `compact-table.tsx`: §7.47; narrow fold through a container query; optional footer row; evidence mode (5 rows + "Show all N rows").
  - `key-value-list.tsx`: §7.20.
  - `data-table.tsx`: §7.19: sortable header buttons with `aria-sort`, edge bleed, detail row, `table-layout: fixed` column widths by prop.
  - `pagination.tsx`: centred variant and count-left variant.
  - `insight-card.tsx`: §7.48 anatomy, insufficient-history and skeleton states.
  - `starter-suggestions.tsx`: §7.45, Assistant and Sandbox variants.
  - `src/styles/bk/data.css`.
- **Acceptance:** A-UI.

**W13 App shell**

- **Files:**
  - Modify `src/app/layout.tsx`:
    - `.bk-shell` = sidebar + `main` (`.bk-content`, max 1120px, 24/32px padding; phone 16px), then `<MobileTabBar/>` as the last child.
    - Remove `<Header/>`, `<Footer/>` and `pt-32`.
    - Remove `disableTransitionOnChange` (250ms theme transition, gated by reduced motion).
  - Create `src/components/layout/app-sidebar.tsx`: §7.1; the footer reuses `SyncStatus`, `SyncButton`, `DemoToggle`, `ThemeToggle` (restyled in parallel by W14; exports unchanged).
  - Create `src/components/layout/mobile-tab-bar.tsx`: ≤ 640px; sticky in flow; 5 tabs; More is active on `/assistant`, `/settings`, `/sync-history`.
  - Create `src/components/layout/more-sheet.tsx`: §9.8 dialog: three links, sync line + "Sync now", Preferences link `/settings#preferences`; focus trap; Escape and outside tap close.
  - Create `src/components/layout/nav-data.ts`.
  - `src/styles/bk/shell.css`, including `.bk-shell:has([data-fullheight])` → `height: 100dvh`, no page scroll, `main` as a flex column. On phone the shell is a column and the tab bar a static row.
  - Delete `src/components/layout/{Header.tsx,footer.tsx,nav.tsx}`.
- **Acceptance:** A-UI on `/sync-history` and `/settings` against `sync-history.html` and `settings.html` (sidebar and tab bar only); tab bar never covers content.
- **Behaviour checks:** all 7 routes reachable on desktop and phone; More sheet keyboard flow. The Assistant height stays wrong until W24 (expected on the branch).

**W14 Sidebar and sync controls**

- **Files:**
  - Modify `src/components/sync-status.tsx`: green dot + "Synced 1 min ago".
  - Modify `src/components/sync-button.tsx`: bordered "Sync now" with loading ring; keep the `SyncErrorDetails` trigger.
  - Modify `src/components/sync-error-details.tsx`: dialog per §7.14 with callout and log box.
  - Modify `src/components/theme-toggle.tsx`: switch row "Dark theme".
  - Modify `src/components/demo-toggle.tsx`: switch row "Demo data"; export `DemoSwitch` for reuse.
  - Create `src/lib/banking/sync-error-map.ts`: the friendly title, description and fix per error kind (network "Bank not reachable"; 401/session "Session expired"; missing credentials "No bank connected"; 500 "Bank system error"), extracted from the existing mapping and used by W27 and W29.
- **Acceptance:** A-UI. Behaviour: a forced sync error opens the details dialog; demo and theme toggles apply app-wide.

**W15 Dashboard mini graphics**

- **Files:** create in `src/components/charts/mini/`:
  - `sparkline.tsx`: 64px slot; domain min..max ±10 %; 12 % area, 1.5px line, 3px end dot; `hero` variant with month labels and no end label; draws left to right in 500ms.
  - `rate-columns.tsx`: 6 columns, zero baseline, top = max rounded up to 10 %; previous months 60 %, current 100 %; negative values as a 2px `--bk-negative` stub.
  - `ratio-bar.tsx`: §8.6: bottom-aligned; fill turns `--bk-negative` above 100 %; average marker with label "5-month avg 72,4 %"; axis labels.
  - `average-columns.tsx`: §7.6a: 84px; 1px baseline; month labels; dashed avg line with "avg" in a 30px gutter; the incomplete month outlined and lightly filled with title "so far, not in the average"; negative net month in `--bk-negative`; rises in 400ms.
  - `src/styles/bk/mini-charts.css`.
- **From:** `dashboard.html:311-400` (drawHero, drawSpark, drawRate, drawRatio, drawAvg).
- **Acceptance:** A-UI, checked when W16 lands; standalone tsc and lint.

### Wave 4

**W16 Dashboard page and tiles**

- **Files:**
  - Rewrite `src/app/page.tsx`:
    - Grid per §9.1 and §9.1a; footer "57 transactions from 1 Nov 2026 to 28 Nov 2026".
    - Page-level empty state, skeletons, negative callout on error.
    - 300ms cross-fade on period change.
    - Keep `useDateRange`.
  - Create `src/components/dashboard/hero-tile.tsx`: two change lines (§5.4/§7.4); count-up in 600ms; sparkline moves under the figures below 560px hero width; display size below 400px.
  - Create `src/components/dashboard/accounts-tile.tsx`.
  - Create `src/components/dashboard/stat-tiles.tsx`:
    - `.bk-stats-row`: 5 / 3+2 / 2 columns.
    - Size container: values step to 24px under 176px.
    - `Delta` per tile; graphic slots from W15; "---" without income.
  - Create `src/components/dashboard/monthly-averages.tsx`: `SectionHeading` meta "Jun to Oct 2026 average, Nov so far".
  - Modify `src/components/dashboard/date-range-picker.tsx`: account menu button + period navigator; date logic unchanged; motion removed.
  - `src/styles/bk/dashboard.css`.
  - Delete `overview-cards.tsx`, `monthly-average-cards.tsx`, `dashboard-shell.tsx`.
- **Contract with W17:** the page imports
  - `MoneyFlowCard({ groups, income, spent, saved, savingsRate, periodLabel })`
  - `SpendingByCategoryCard({ groups, total, periodLabel })`
  - `BalanceHistoryCard({ monthEnds, accounts, selectedAccountId })`
  - `IncomeExpensesCard({ months: sparkMonths })`
- **Acceptance:** A-UI against `dashboard.html`. Behaviour: period navigation and account filter; the period persists across reloads.

**W17 Dashboard charts**

- **Files:**
  - Create `src/components/dashboard/money-flow-card.tsx`: SVG fan; link opacity 35→85 % (dark) / 20→70 % (light); collision pass; Saved label "25,7 % of income"; no Saved band when net is negative; ribbons fade in over 800ms; below 520px card width switches to `money-flow-bar.tsx`.
  - Create `src/components/dashboard/money-flow-bar.tsx`: §8.6 phone stacked bar.
  - Create `src/components/dashboard/spending-by-category-card.tsx`: donut r=60, 22px, 2px gaps, centre "3.167 €" + "spent", 600ms sweep. Legend with the Other "Includes …" note; donut left with a 2-column legend at 520px or wider.
  - Rewrite `src/components/dashboard/balance-history-chart.tsx` (exports `BalanceHistoryCard`): ECharts; `balanceDomain`; no area fill when the axis is non-zero; 118px end labels with collision and leader lines; value legend under 240px plot width; single account means one line and no legend.
  - Rewrite `src/components/dashboard/income-expenses-chart.tsx` (exports `IncomeExpensesCard`): bars at most 20px (30 % of slot, min 8px), 4px gap, `--bk-spend` for expenses, solid 2px net line with 8px dots. **Keep the click handler → `/transactions?dateFrom&dateTo`** through `ThemedChart` `onEvents`.
  - `src/styles/bk/dashboard-charts.css`.
  - Delete `category-breakdown-chart.tsx`.
- **From:** `dashboard.html:402-584`.
- **Acceptance:** A-UI. Behaviour: click-a-month; Sankey and legend amounts match exactly (Other 300,29 €); rapid period switching without console errors.

**W18 Insights page and top cards**

- **Files:**
  - Rewrite `src/app/(dashboard)/insights/page.tsx`:
    - `getInsights()`; header basis "Based on Jun to Oct 2026, all accounts"; footer data rule.
    - Grid per §9.2 (`grid-template-rows: auto 1fr auto`, tablet and phone orders).
    - Page-level empty state, skeletons, error callout with "Try again".
  - Modify `src/components/insights/balance-forecast-card.tsx`: ECharts dashed line + band; Today hollow dot; 272px summary column at 680px or wider; caveat; insufficient state.
  - Create `src/components/insights/budget-split-card.tsx`: you-vs-guideline bar (§7.53); pp differences; deficit mode.
  - Modify `src/components/insights/safety-net-card.tsx`: zone meter (§7.49), badge, facts.
  - `src/styles/bk/insights.css`.
  - Delete `src/components/insights/shared.tsx` and `src/components/dashboard/budget-split-strip.tsx`.
- **Contract with W19:** the cards take W08 types (`RecurringInsight`, `VolatilityInsight`, `WeekdayInsight`, `LastThirtyDaysInsight`) as `data`. W19 must not import `insights/shared`.
- **Acceptance:** A-UI against `insights.html` and `?state=insufficient`.

**W19 Insights lower cards**

- **Files:**
  - Modify `recurring-expenses-card.tsx`: static `CategoryBar`, `CompactTable` (all rows, fold under 500px), income note.
  - Modify `expense-volatility-card.tsx`: SVG deviation chart (§7.50).
  - Modify `weekend-spending-card.tsx`: Mon–Sun columns, legend, tooltips via `<title>`.
  - Modify `financial-pulse-card.tsx`: 30 daily columns, broken outlier (§7.51), income lane (§7.52), weekly labels; no smoothed line.
  - `src/styles/bk/insights-charts.css`.
- **From:** `insights.html:409-543`.
- **Acceptance:** A-UI. Values match figures.md; only one column is broken.

**W20 Transactions filter bar**

- **Files:**
  - Rewrite `src/components/transactions/transaction-filters.tsx` (exports `TransactionFilterBar`): search (min 280px; clear button) plus four triggers; row 2 of chips only while a filter applies; phone 2×2 grid.
  - Create `filter-trigger.tsx`: §7.28 (active state, count in `--bk-primary` 600).
  - Create `filter-popovers.tsx`: category and account checkbox rows with counts (empty options muted); period presets plus custom dates; amount via `AmountField` with Apply on Enter.
  - Create `filter-chips.tsx`: §7.29, focus moves on removal.
  - `src/styles/bk/transactions-filters.css`.
- **Contract:** `TransactionFilterBar({ value: TxFilterState, counts, accounts, onChange(patch: Partial<TxFilterState>), onClearAll })`, where `TxFilterState = { search, categories: string[], accounts: string[], minAmount?, maxAmount?, dateFrom?, dateTo? }`. The type is defined by W21 in `filter-state.ts`. The period preset is _derived_ from `dateFrom`/`dateTo`; no new URL param.
- **Acceptance:** A-UI against `transactions.html?state=filtered`.

**W21 Transactions page, summary, list**

- **Files:**
  - Modify `src/app/transactions/page.tsx`: URL parsing through `filter-state.ts`; `updateParams` kept; summary from the whole filtered set; table head "23 of 298 transactions" with "Showing 1 to 50"; paging scrolls the table head into view; empty-result and page-level empty states.
  - Create `src/components/transactions/filter-state.ts`: parse/serialize the 10 params and preset derivation.
  - Modify `transaction-summary-strip.tsx`: §7.30 cells; interactive `CategoryBar` that sets the `categories` param (Other selects its members).
  - Modify `transaction-table.tsx`: shared `DataTable` with fixed column widths (§9.3); amount sort by magnitude; switches to the list below 600px card width.
  - Create `transaction-list.tsx`: §7.32 rows; day headers with the net in `--bk-text-secondary`; account only when more than one account appears; date only when not sorted by date; "Sort" select.
  - Modify `shared.tsx`.
  - `src/styles/bk/transactions.css`.
- **Acceptance:** A-UI against `transactions.html`, `?state=filtered` and `?state=empty`.
- **Behaviour:** all 10 params round-trip through reload and Back; every filter change resets `page`; the dashboard month click lands with a period chip.

**W22 Sandbox rules**

- **Files:**
  - Create `src/components/sandbox/rule-row.tsx`: §7.41; impact tone; off state.
  - Create `rule-editor.tsx`: four editors per §9.4; the bipolar slider fills from the centre; `aria-valuetext`; cancel list is fixed payments only, largest first.
  - Create `rules-card.tsx`: head, accordion (one editor open), starters when empty, footer baseline line.
  - Create `scenario-menu.tsx`: `MenuButton` with Save / Rename / Delete dialogs.
  - Modify `src/hooks/use-scenarios.ts`: `addRule` returns the id; `restoreRule(rule, index)` for Undo; type defaults per §9.4.
  - `src/styles/bk/sandbox-rules.css`.
  - Delete `rule-card.tsx`.
- **Contract:** `RulesCard({ rules, impacts, expandedId, onExpand, onToggle, onChange, onRemove, onAdd, recurringOptions, spanLabel })`.
- **Acceptance:** A-UI against `sandbox.html`. Adding a rule focuses its first control.

**W23 Sandbox page and results**

- **Files:**
  - Modify `src/app/(dashboard)/sandbox/page.tsx`:
    - Header with description and scenario menu.
    - 5/12 + 7/12 layout; results column sticky when the viewport is at least 880px tall.
    - Remove the recurring dedupe at 494-510.
    - Toast "Removed <name>" with Undo (sonner action, 6 s).
    - Page-level state when history is insufficient; motion removed.
  - Create `result-hero.tsx`: with and without rules; milestones.
  - Rewrite `comparison-chart.tsx`: ECharts; scenario and baseline lines; ±σ√m band; `balanceDomain`; below zero in negative colour; event hairlines; end labels with collision or legend values; x-label thinning; keep the dispose guard via `ThemedChart`.
  - Create `safety-compare.tsx`: badge + `CompareRows`.
  - Create `result-bar.tsx`: §7.42; IntersectionObserver on the hero; shown below 1280px only.
  - `src/styles/bk/sandbox.css`.
- **Acceptance:** A-UI. Impacts add up to the hero figure on screen. The baseline 10-year figure equals the Insights projection (~160.987 €). Undo restores the rule in its place.

**W24 Assistant page and composer**

- **Files:**
  - Modify `src/app/(dashboard)/assistant/page.tsx`:
    - Root carries `data-fullheight`; delete the `calc()` at 483-484.
    - Header 72px (68px phone) with profile switcher and Clear (confirm dialog).
    - Thread `role="log"`; stays put while scrolled up more than 100px.
    - Bottom block: error callout above the composer.
    - `stop()` from `useChat`; marks `metadata.stopped`; focus returns to the composer.
    - Page states in priority order; 300ms delay before the loading ring.
  - Modify `chat-input.tsx` (composer, §7.44): auto-grow 1–4 lines; Send/Stop; counter from 1.800 characters; max 2.000.
  - Modify `chat-error-banner.tsx`: becomes the negative `Callout`; keep the parsing and `retryAfterSeconds` countdown logic.
  - Modify `profile-switcher.tsx`: `MenuButton`; plain muted model text when there is one profile.
  - Modify `empty-states.tsx`: page-level states and the empty conversation with the privacy line.
  - Modify `starter-chips.tsx`: wraps `StarterSuggestions`.
  - `src/styles/bk/assistant.css`.
- **Acceptance:** A-UI against `assistant.html?state=conversation|empty|streaming|error|unconfigured|nodata`.
- **Behaviour:** persistence reload; Stop keeps partial text and shows "Stopped"; the follow-up after Stop succeeds; viewport height at all three widths.

**W25 Assistant messages and evidence**

- **Files:**
  - Modify `chat-message.tsx`: bubbles; meta row with copy; prose rules; non-blinking caret; Stopped and Interrupted states; live step list while running; `article` labels; motion removed.
  - Create `step-list.tsx`: §7.46, from W04 `deriveSteps`.
  - Modify `tool-evidence-panel.tsx`: provenance disclosure, collapsed by default, summary line always visible; compact table with 5 rows and "Show all"; truncation note; "This answer may be missing data from one lookup". Drop `AnimatePresence`.
  - `src/styles/bk/assistant-messages.css`.
- **Acceptance:** A-UI on the streaming and conversation states; evidence never opens by itself.

**W26 Assistant charts**

- **Files:**
  - Modify `visualization-renderer.tsx`: 200px (180px phone); "View data" toggle; parse-failure fallback; drop `AnimatePresence`.
  - Modify `src/lib/ai/visualization-mapper.ts`: delete the palette at 42-62 and use `chart-theme`; ignore any colour in specs; spend columns with the asked-about month at 100 % and its value label; avg line over complete months.
  - Modify `charts/bar-chart-view.tsx` and `charts/line-chart-view.tsx`: use `ThemedChart`.
  - Modify `charts/stat-card.tsx`: stat value treatment.
  - Modify `charts/table-view.tsx`.
  - Modify `charts/data-table.tsx`: a thin adapter over `CompactTable` that keeps its exports, so W25's imports stay valid.
  - Delete `charts/pie-chart-view.tsx`; pie specs render through `CategoryBar`.
- **Acceptance:** A-UI. Category colours match the dashboard; no dispose errors.

**W27 Settings page, bank connection, preferences**

- **Files:**
  - Modify `src/app/settings/page.tsx`: four sections, header description, `#preferences` anchor.
  - Modify `src/components/settings/bank-connection-card.tsx`:
    - Connection status block (§7.35) with its four states, `aria-live` badge.
    - Failed state: callout with the fix first, using `sync-error-map`.
    - Cookie field (stacked row, monospace, show/hide, write-only help); how-to disclosure with `.bk-ol`; lock note.
    - Drop `AnimatePresence`.
  - Create `src/components/settings/preferences-panel.tsx`: theme segmented control + `DemoSwitch`.
  - Modify `src/actions/credentials.actions.ts` and `src/config/credentials.ts`: return the saved date and the **last 4 characters only** (today the code also shows the first 5 at `credentials.ts:70`).
  - `src/styles/bk/settings.css`.
- **Acceptance:** A-UI against `settings.html`. Behaviour: Preferences and sidebar toggles stay in step; a failed sync shows the callout and the details flow.

**W28 Settings accounts and AI profiles**

- **Files:**
  - Modify `account-management-card.tsx`: entity rows; "Not seen since" question from `lastSeenAt` versus the last successful sync; muted closed rows; confirm dialogs.
  - Modify `ai-provider-card.tsx`: Profiles panel; inline add/edit; panel-level empty state with "Add profile".
  - Modify `ai-profile-form.tsx`: two columns from 600px; OpenAI custom-endpoint disclosure; Ollama info callout; footer order; delete as a danger-text button at the far left, disabled for the last profile with a tooltip.
  - Modify `ai-model-combobox.tsx`: §7.39.
  - `src/styles/bk/settings-entities.css`.
- **Acceptance:** A-UI. Only one inline form open at a time; focus returns after Save or Cancel.

**W29 Sync history**

- **Files:**
  - Modify `src/app/sync-history/page.tsx`: server fetch; header with description and "Sync now"; page-level empty state.
  - Create `src/lib/banking/sync-history-summary.ts`: last-30-days figures, partial counts only when records carry them, duration presence.
  - Create `src/components/sync-history/summary-cards.tsx`.
  - Create `src/components/sync-history/run-strip.tsx`: §7.54, height by status.
  - Create `src/components/sync-history/runs-table.tsx`: segmented filter "All runs | With errors (N)"; Duration column only when `durationMs` exists; "–" for counts on failed runs; error detail rows with callout and log box; count-left pagination; phone list rows.
  - `src/styles/bk/sync-history.css`.
- **Acceptance:** A-UI against `sync-history.html`. Behaviour: error rows show friendly text and the raw message; "Open settings" fix for an expired session.

### Wave 5

**W30 Polish and enforcement**

- **Files:**
  - Modify `eslint.config.mjs`: design rules to **error**.
  - Final pass over `src/components/ui/{slider,dialog,alert-dialog,input,tooltip,calendar}.tsx` against §7.8–7.15 (named exception).
  - Modify `package.json`: remove `motion` if `grep "motion/react" src` returns nothing.
  - Clean `src/styles/bk/*`: merge or delete empty stubs and update `index.css`.
- **Acceptance:**
  - `npm run lint:design` reports 0.
  - `npm run lint` shows no new errors.
  - tsc, `npm run build` and `npm run check:engine` pass.
  - The full screenshot sweep of all seven pages and their states.
  - Every behaviour in §3 re-checked.

**W31 Docs**

- **Files:**
  - `docs/PROJECT-STATE.md`: summary, files, blockers, next steps.
  - `docs/PRD.md`: lines 18 and 313–316.
  - `AGENTS.md`: replace the "Neo-Glass theme specifics" passage with Vivid rules — panel construction, `.bk-*` classes in `src/styles/bk`, `lint:design`, `check:engine`, no colour literals outside `chart-theme.ts` and the token blocks.
  - `docs/design/ai-assistant-ui.md`: lines 30, 298, 1481–1485.
  - `README.md`: fonts, design system, scripts.
  - `.claude/agents/designer-high.md`: lines 36–43 and 55–60+, aligned to §1/§2 principles.
  - Optional: mark §13.9/13.10 items done in `DESIGN-SYSTEM.md`.
- **Acceptance:** no "Neo-Glass", "glass", "backdrop-blur" or "gradient text" left in guidance files.

## 6. Risks

- **R1 – `data-*` parts.** Steps sent as stream data parts would end up in persisted messages, and the route's allowlist would reject the next request. Mitigation: steps are derived on the client (W04), verified in W24.
- **R2 – Partial sync.** A partial run must not move `since` forward for the failed account. Mitigation: the `since` lookup stays on `success` only (W06).
- **R3 – Changed calculation results.** W02 changes results but not signatures, so the old Insights and Sandbox UIs show complete-month figures before their redesign lands. This is intended. The check scripts catch regressions.
- **R4 – Wave 4 parallel pairs.** Mitigation: the prop contracts are written above; within each pair merge in the order listed (W17, W19, W20, W22, W25 and W26, W28 before their page owners). Exception: W21 is the page owner but merges before W20, because it defines the `TxFilterState` type in `filter-state.ts` that W20 imports.
- **R5 – Off-scale font sizes in the spec.** §4.2 says the type scale is closed, but the spec also uses 13.5px (nav), 15px and 17px (empty states, dialog title, logo) and 20px (donut centre). The CSS check allowlists them. W31 should note this in the spec or have the designer decide.
- **R6 – Date-dependent figures.** "Nov so far" and relative times depend on today's date. The check scripts pin `TODAY = 2026-11-28`; screenshot review allows for these differences.
- **R7 – Tooling availability.** `npx tsx` and Playwright are downloaded on demand and are not dependencies. If `tsx` is unavailable, run the checks with `node --experimental-strip-types` and an alias loader.

## 7. Done when

- All five lines of acceptance pass: `npx tsc --noEmit`, `npm run build`, `npm run lint:design` (errors on), `npm run check:engine`, and the full screenshot sweep at 1440/1024/390 in dark and light.
- Every behaviour in §3 is re-checked.
- Every average names its months; no average includes November.
- Category amounts are identical across the Sankey, donut, legend, transactions bar, insights bar and the phone bar.
- No colour literal remains outside `src/lib/chart-theme.ts` and the token blocks in `globals.css`.
