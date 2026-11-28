# BanKing Design System

Version 1.0 — November 2026

---

## 1. Principles

1. **Numbers first.** The person using this opens it to read money. Every layout decision starts with the question: where do the numbers go?
2. **Colour has jobs.** Neutral surfaces. One interactive accent. Semantic colours reserved for meaning. Category colours for identity. Nothing decorative.
3. **Structure, not decoration.** Hierarchy comes from position, weight, and size — not from gradients, glows, blur, or animation. Not every block is a rounded card.
4. **Both themes are the same product.** Dark and light are designed together, not derived. Every token exists in both.
5. **States are part of the system.** Empty, loading, and error states have one pattern each, applied everywhere. A page with no data shows one empty state, never a stack of empty panels.
6. **Restraint is the craft.** When in doubt, remove.

---

## 2. Colour

### 2.1 Surfaces

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bk-ground` | `#f8f9fb` | `#0f1114` | Page background |
| `--bk-panel` | `#ffffff` | `#1a1d21` | Panels (cards that earn a border) |
| `--bk-panel-alt` | `#f3f5f7` | `#1f2228` | Skeleton fills, track fills, alternating rows |
| `--bk-floating` | `#ffffff` | `#252830` | Popovers, dropdowns, dialogs, toasts |

### 2.2 Text

| Token | Light | Dark | Contrast on panel | Use |
|---|---|---|---|---|
| `--bk-text` | `#111827` | `#f3f4f6` | 16:1 / 13.6:1 | Primary text, headings, values |
| `--bk-text-secondary` | `#4b5563` | `#9ca3af` | 8:1 / 7:1 | Labels, descriptions, chart axis text |
| `--bk-text-muted` | `#6b7280` | `#7f8694` | 5.3:1 / 4.6:1 | Captions, timestamps, pagination |
| `--bk-text-faint` | `#848b96` | `#5c6370` | 3.8:1 / 3.5:1 | De-emphasised cents/currency (24px+ only) |

### 2.3 Borders & rules

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bk-border` | `#e2e5ea` | `#2d3139` | Panel borders, input borders, table header rule |
| `--bk-border-subtle` | `#eef0f3` | `#22262c` | Table row dividers |
| `--bk-rule` | `#d1d5db` | `#3b4049` | Horizontal rules in summary bands |

### 2.4 Interactive accent

Derived from the product's own mark (the violet-to-cyan glass B in `public/logo-dark.png`). The logo's dominant hue sits at OKLCH ~280 (blue-violet). The accent is shifted from stock Tailwind indigo-600 to a true violet at hue 280 that descends from the mark.

| Token | Light | Dark |
|---|---|---|
| `--bk-primary` | `#5f43c6` | `#9b85e3` |
| `--bk-primary-hover` | `#4f36b0` | `#8872d4` |
| `--bk-primary-fg` | `#ffffff` | `#ffffff` |
| `--bk-primary-subtle` | `#f0ecfa` | `#1f1836` |

### 2.5 Semantic

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bk-positive` | `#177b3c` | `#5cd98a` | Income values, positive deltas |
| `--bk-positive-bg` | `#edf8f1` | `#071f12` | Positive badge background |
| `--bk-negative` | `#bf3030` | `#e87070` | Negative deltas, things needing attention |
| `--bk-negative-bg` | `#fcf0f0` | `#2a0d0d` | Negative badge, error backgrounds |
| `--bk-warning` | `#a86a08` | `#e8b430` | Warning states, demo mode indicator |
| `--bk-warning-bg` | `#fdf7ea` | `#231905` | Warning badge background |
| `--bk-info` | `#2860c4` | `#6da1e8` | Informational states |
| `--bk-destructive` | `#c93030` | `#e85050` | Error borders, destructive actions |

**Critical rule: expenses are NOT red.** Expenses are the normal case and use `--bk-text` (default text colour). Only income gets the semantic positive green. Reserve `--bk-negative` for things that need attention (negative deltas where "down" is bad, errors). Direction of money is always carried by explicit `+` and `−` signs; colour reinforces but never acts alone.

### 2.6 Category palette (10 slots)

Validated with the dataviz six-checks validator. Slots 1–8 pass all adjacent-pair CVD gates in both modes (worst adjacent CVD Delta E: 11.8 light, 10.1 dark). Four light-mode colours sit below 3:1 on white — ship with visible direct labels or a table view (the relief rule).

| Slot | Bound to | Light | Dark |
|---|---|---|---|
| 1 | Groceries | `#257de0` | `#338ced` |
| 2 | Rent | `#f47230` | `#e76624` |
| 3 | Bills | `#00b894` | `#00a888` |
| 4 | Shopping | `#f2a600` | `#d28e05` |
| 5 | Dining | `#ee7fac` | `#e24d8b` |
| 6 | Transport | `#008a17` | `#0aac23` |
| 7 | Entertainment | `#6a4ce2` | `#9887ef` |
| 8 | Healthcare | `#ec4647` | `#eb6263` |
| 9 | Travel | `#5b8fb9` | `#6fa0cc` |
| 10 | Subscriptions | `#9c6644` | `#b87a50` |
| — | Other | `#8b8b8b` | `#6b6b6b` |
| — | Income | `#177b3c` | `#5cd98a` |

**Account colours** (balance history, not from the category palette):

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bk-account-1` | `#2d94a8` | `#40b5cc` | First account line (Girokonto) |
| `--bk-account-2` | `#b8842e` | `#d4a04a` | Second account line (Tagesgeldkonto) |

**Binding is permanent.** A category keeps its colour regardless of which categories are visible. Filtering out a category never repaints the survivors.

### 2.7 Chart chrome

| Token | Light | Dark |
|---|---|---|
| `--bk-chart-surface` | `#ffffff` | `#1a1d21` |
| `--bk-chart-grid` | `#eaecef` | `#2d3139` |
| `--bk-chart-axis` | `#c2c6cc` | `#4b5563` |
| `--bk-chart-ink` | `#4b5563` | `#9ca3af` |
| `--bk-chart-ink-secondary` | `#6b7280` | `#7f8694` |

### 2.8 Elevation (shadows)

| Level | Light | Dark | Use |
|---|---|---|---|
| sm | `0 1px 2px rgba(0,0,0,0.04)` | `0 1px 2px rgba(0,0,0,0.25)` | Subtle lift (optional on panels) |
| md | `0 2px 8px rgba(0,0,0,0.07)` | `0 2px 8px rgba(0,0,0,0.35)` | Dropdowns |
| lg | `0 4px 16px rgba(0,0,0,0.10)` | `0 4px 16px rgba(0,0,0,0.45)` | Dialogs, toasts |

Panels use border only (no shadow) in dark mode. Floating elements (popovers, dialogs) use `shadow-lg`.

### 2.9 Contrast table

Text and UI colour pairs the system relies on:

| Pair | On surface | Ratio | Passes |
|---|---|---|---|
| `--bk-text` on panel | Light | 16:1 | AAA |
| `--bk-text` on panel | Dark | 13.6:1 | AAA |
| `--bk-text-secondary` on panel | Light | 8:1 | AAA |
| `--bk-text-secondary` on panel | Dark | 7:1 | AA |
| `--bk-text-muted` on panel | Light | 5.3:1 | AA |
| `--bk-text-muted` on panel | Dark | 4.6:1 | AA |
| `--bk-text-faint` on panel | Light | 3.8:1 | AA-large only |
| `--bk-text-faint` on panel | Dark | 3.5:1 | AA-large only |
| `--bk-primary` on panel | Light | 7.0:1 | AA |
| `--bk-primary` on panel | Dark | 5.6:1 | AA |
| `--bk-positive` on panel | Light | 5.7:1 | AA |
| `--bk-positive` on panel | Dark | 9.9:1 | AAA |
| `--bk-negative` on panel | Light | 5.9:1 | AA |
| `--bk-negative` on panel | Dark | 5.8:1 | AA |
| `--bk-primary-fg` on `--bk-primary` | Light | 7.0:1 | AAA |
| `--bk-primary-fg` on `--bk-primary` | Dark | 4.3:1 | AA |

---

## 3. Typography

### 3.1 Typeface

**IBM Plex Sans** — one family for everything. Loaded via `next/font/google` in the app. Chosen for:
- Excellent tabular lining figures at both 13px (table cells) and 48px (hero number)
- Clear distinction between similar characters (`1`, `l`, `I`, `0`, `O`)
- Professional but distinctive — the rounded `a` and double-storey `g` give it character without being showy

No second typeface. No monospace for data labels.

### 3.2 Type scale (closed — no sizes outside this set)

| Name | Size | Line height | Weight | Use |
|---|---|---|---|---|
| caption | 11px | 16px | 400 | Timestamps, axis labels, meta text |
| small | 13px | 20px | 400–500 | Table cells, secondary text, chart labels, filter pills |
| body | 15px | 24px | 400 | Default body, descriptions, form labels |
| subhead | 17px | 24px | 500–600 | Panel titles, card section headers |
| title | 20px | 28px | 600 | Page titles |
| stat | 24px | 32px | 600 | Stat tile values |
| display | 36px | 44px | 600 | Large stat values (not currently used; available for dense layouts) |
| hero | 48px | 56px | 600 | Hero figure (total balance on dashboard) |

### 3.3 Case

**Sentence case everywhere.** No all-caps tracked labels, no uppercase headings. The only uppercase text in the app is abbreviations that are natively uppercase (IBAN, DSL, etc.).

### 3.4 Numeric variants

- **Proportional figures** (default): hero figure, stat tile values, inline numbers in text. Looks natural at large sizes.
- **Tabular lining figures** (`font-variant-numeric: tabular-nums lining-nums`): table amount columns, axis tick labels, any column where numbers must align vertically. Applied via the `.tabnum` class.

---

## 4. Money format

One treatment, applied everywhere. Format: de-DE (`24.198,06 €`).

### 4.1 Structure

```
[sign] [integer] [,fractional] [ €]
```

- **Sign**: explicit `+` for income/positive, `−` (unicode minus U+2212) for expenses/negative. Omitted only for balance amounts that are always positive.
- **Integer**: thousands separated by `.`, in the full font weight of its context.
- **Fractional (cents)**: at 0.72em of the integer size, in `--bk-text-muted` colour, weight 400.
- **Currency**: ` €` (space + euro sign), same treatment as fractional.

### 4.2 HTML pattern

```html
<span class="money">
  <span class="money-sign">−</span>
  <span class="money-int">3.167</span>
  <span class="money-frac">,05</span>
  <span class="money-cur"> €</span>
</span>
```

### 4.3 Cents rule

Cents are de-emphasised (0.72em, muted colour, weight 400) **in stat tiles and hero figures** where the integer is the primary reading and the cents are subordinate detail. Cents are rendered at **full size (1em)** in data tables and summary strips where every digit must align vertically for scanning. The `.money--table` class switches to this full-size treatment.

### 4.4 In tables

Add `.money--table` to the container. This switches to `tabular-nums` and renders cents/currency at full size (1em) so digits align vertically.

### 4.5 Number and date formatting

- **Percentages**: de-DE with space before the percent sign: `25,7 %`, `+3.494,0 %`. Thousands separator in percentages above 999: `+3.494,0 %` (three thousand four hundred ninety-four percent).
- **Date format**: `28 Nov 2026` everywhere (day month-name year). No US month-first format.
- **Delta text**: show "vs last month" once for the whole stat band, not on each individual stat cell.

---

## 5. Spacing & radius

### 5.1 Spacing scale (4px grid)

`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80`

Key application:
- Panel padding: 20px horizontal, 16px top header, 20px bottom body
- Page content padding: 32px all sides
- Section gap: 32px
- Grid gap: 20px
- Stat cell padding: 16px vertical, 24px between cells

### 5.2 Radius scale (with roles)

| Radius | Use |
|---|---|
| 0 | Dividers, hairlines, table rows |
| 2px | Category markers, small indicators |
| 4px | Buttons, badges, filter pills, bar chart data-ends |
| 6px | Panels, inputs, selects, sidebar nav items, dialogs |
| 8px | Popovers (only where more distinction is needed) |
| 50% | Circular elements (status dots, avatars) |

No radius larger than 8px in the system. No `rounded-xl`, no `rounded-2xl`, no `rounded-full` on rectangular elements.

---

## 6. Surfaces & elevation

### 6.1 Three levels

| Level | Background | Border | Shadow | Use |
|---|---|---|---|---|
| **Ground** | `--bk-ground` | — | — | Page background |
| **Panel** | `--bk-panel` | 1px `--bk-border` | None (optional `shadow-sm` in light mode) | Charts, tables, settings sections |
| **Floating** | `--bk-floating` | 1px `--bk-border` | `shadow-lg` | Popovers, dialogs, toasts |

### 6.2 What earns a panel

A panel is used for content blocks that contain interactive data: charts, data tables, settings forms, scenario configurations. A panel has a border and optional title bar.

**What sits on the ground (no panel):**
- The summary band (hero figure + stat row) — separated by horizontal rules
- Monthly averages stat row
- Page headers
- Filter rows

**Rule: no panels inside panels.** If a card contains content that needs a visual container, that content sits on the card surface using spacing and rules — not a nested card.

---

## 7. App shell & navigation

### 7.1 Desktop sidebar (220px)

```
┌────────────────────┐
│ [B] BanKing        │
├────────────────────┤
│ ● Dashboard        │
│   Insights         │
│   Transactions     │
│   Sandbox          │
│   Assistant        │
│   Settings         │
│   Sync history     │
│                    │
│                    │
├────────────────────┤
│ ● Synced 1m ago    │
│ [Sync now]         │
│ Demo data    ○──   │
│ Dark theme   ──○   │
└────────────────────┘
```

- Logo: solid-colour indigo square (6px radius) with "B", followed by "BanKing" in subhead weight.
- Nav items: 14px, icon (18px, stroke-width 1.75) + label. Active state: `--bk-sidebar-active-bg` background, `--bk-sidebar-active-text` colour, weight 500. Hover: `--bk-sidebar-hover-bg`.
- Foot: sync status dot + text, "Sync now" button, demo toggle, theme toggle. Separated from nav by a 1px border-top.

### 7.2 Mobile bottom tab bar

5 tabs at the bottom: Dashboard, Insights, Transactions, Sandbox, More.
- More opens a sheet with: Assistant, Settings, Sync history, plus sync/demo/theme controls.
- Each tab: icon (20px) + label (10px). Active tab uses `--bk-primary`. Minimum touch target: 44px height.
- Bar background: `--bk-panel`, border-top: 1px `--bk-border`.

---

## 8. Component specifications

### 8.1 Page header

- Title in `title` scale (20px, weight 600), flush left.
- Filters right-aligned on the same line: account selector + period navigator.
- No subtitle, no greeting, no filler copy.

### 8.2 Panel

- Background: `--bk-panel`. Border: 1px `--bk-border`. Radius: 6px.
- Head: 16px top / 20px horizontal padding. Title in `body` scale (15px, weight 600). Optional subtitle in `small` scale muted. Optional right-aligned meta in `small` scale muted.
- Body: 20px horizontal / 20px bottom padding.
- No backdrop-blur. No gradient overlay. No hover-scale.

### 8.3 Stat / KPI

**Hero figure** (one per page, the number the page leads with):
- Label in `small` scale muted, 4px below.
- Value in `hero` scale (48px, weight 600, letter-spacing -0.02em), money format.

**Stat row** (secondary figures, separated by vertical rules):
- Container: `display: flex`, `border-top` and `border-bottom` in `--bk-border`. Sits on the page ground, not inside a panel.
- Each cell: flex basis 160px. Label in `small` muted, value in `stat` scale (24px, weight 600), optional delta below.
- Vertical rule: 1px `--bk-border` between adjacent cells via `border-left`.

**Delta indicator:**
- Arrow icon (14px) + signed percentage + optional comparison text. 13px, weight 400.
- Colour: `--bk-positive` when up is good, `--bk-negative` when up is bad (expenses increased). Both carry explicit `+`/`−` signs.

### 8.4 Button

| Variant | Background | Text | Border | Use |
|---|---|---|---|---|
| Primary | `--bk-primary` | `--bk-primary-fg` | none | Primary actions (Sync, Save) |
| Secondary | transparent | `--bk-text` | 1px `--bk-border` | Secondary actions |
| Ghost | transparent | `--bk-text-secondary` | none | Tertiary actions, icon buttons |

Sizes: default (padding 8px 16px, 14px text, 6px radius) and small (padding 4px 10px, 13px text, 4px radius).

### 8.5 Input & select

- Border: 1px `--bk-border`. Background: `--bk-panel`. Radius: 6px.
- Text: 14px. Padding: 8px 12px.
- Focus: 2px `--bk-primary` outline, offset -1px. Border becomes transparent.
- Search input: 16px search icon positioned absolutely at left, input has 36px left padding.
- Select trigger: same styling as button--secondary, with a chevron-down icon.

### 8.6 Badge / status

- Padding: 2px 8px. Font: 12px, weight 500. Radius: 4px.
- Variants: muted (panel-alt bg, secondary text), positive, negative, warning, info. Each uses its semantic bg + text colour pair.
- Demo mode indicator: warning-bg + warning text, with a wrench icon.

### 8.7 Category marker

- 8px square, 2px radius, filled with the category colour.
- Used in: table category column, horizontal bar chart labels, chart legends.

### 8.8 Data table

- Font: 13px. Header: weight 500, muted colour, bottom border in `--bk-border`. Rows: subtle bottom border in `--bk-border-subtle`.
- Amount column: right-aligned, tabular-nums, weight 500. Income uses `--bk-positive`. Expenses use default text colour.
- Description column: primary line (weight 500) + secondary line (12px, muted) stacked.
- Category column: dot marker + category name.
- Pagination: centred row below the table. "Previous / Page X of Y / Next" with ghost buttons.
- Table sits inside a panel. Wide tables get `overflow-x: auto`.

### 8.9 Filter pills

- Display: inline-flex, icon + label. 13px. Padding: 4px 12px. Border: 1px `--bk-border`. Radius: 4px.
- Hover: border and text switch to `--bk-primary`.
- Sits in a horizontal row above the content they filter.

### 8.10 Switch / toggle

- 36px wide, 20px tall. Track: `--bk-border` unchecked, `--bk-primary` checked. Thumb: 16px circle in `--bk-panel`.

### 8.11 Dialog

- Background: `--bk-floating`. Border: 1px `--bk-border`. Radius: 8px. Shadow: `shadow-lg`. Max-width: 480px.
- Padding: 24px. Title: subhead scale (17px, weight 600). Description: 14px secondary. Actions row: right-aligned buttons with 8px gap.
- Backdrop: `rgba(0,0,0,0.5)`.

### 8.12 Toast

- Fixed bottom-right (24px inset). Background: `--bk-floating`. Border: 1px `--bk-border`. Radius: 6px. Shadow: `shadow-lg`.
- Icon (16px) + text (14px). Success icon: `--bk-positive`. Error icon: `--bk-destructive`.

### 8.13 Empty state

**Page-level** (no data at all — replaces all page content):
- Centred, 80px vertical padding.
- Icon: 48px, `--bk-text-faint`.
- Title: subhead scale (17px, weight 500, secondary colour).
- Description: body scale (15px, muted), max-width 400px.
- Actions: primary + secondary buttons.
- Text tells the user what to do next: sync accounts or enable demo data.

**Panel-level** (data exists but this panel has none for the current filters):
- Centred in the panel body, 40px vertical padding.
- Icon: 32px, `--bk-text-faint`.
- Title: body scale (15px, weight 500, secondary colour).
- Description: small scale (13px, muted), max-width 320px. "No data for this period. Try a wider date range."
- No buttons (the page-level filters control the data).

**Rule: a page never shows a stack of panel-level empties.** When no panels have data, the page switches to its page-level empty state.

### 8.14 Loading skeleton

- Rounded rectangles (`--bk-panel-alt` background, 4px radius) that pulse in opacity (1 → 0.5 → 1, 1.5s ease-in-out).
- Skeletons match the final layout: hero skeleton is 48px tall, stat skeleton is 32px, chart skeleton fills the chart area, bar skeletons match horizontal bar widths.
- Respects `prefers-reduced-motion`: no animation, 0.7 opacity instead.

### 8.15 Inline error

- Background: `--bk-panel` (panel surface, not a coloured slab). Border: 1px `--bk-border`. Radius: 6px.
- Icon (18px, `--bk-negative`) on the left. Text in `--bk-text` (normal text colour). Bold for the error name, normal for the description.
- Recovery action buttons below the text: secondary and ghost variants (Retry, Open settings).

---

## 9. Chart language

### 9.1 Mark specs

| Mark | Spec |
|---|---|
| Bar / column | <=24px thick, 4px rounded data-end, square at baseline, grow from baseline |
| Line | 2px, round join/cap |
| End-dot | >=8px diameter, filled with series colour, 2px surface-colour ring |
| Area fill | Series hue at ~6–10% opacity (a wash, not a solid block) |
| Gridlines | Hairline (1px), solid, `--bk-chart-grid` |
| Axis / baseline | 1px, `--bk-chart-axis` |

### 9.2 Spacers

- **2px surface gap** between touching marks (adjacent bars, stacked segments).
- **2px surface ring** on dots and end-markers.

### 9.3 Labels

- Y-axis ticks: tabular-nums, `--bk-chart-ink-secondary`, 10px. Round to clean numbers, compact above 10k (10k, 20k).
- X-axis labels: `--bk-chart-ink-secondary`, 10–11px.
- Direct labels: selectively applied — endpoint, extreme, or the one value that matters. Never on every data point. 10–11px, weight 500, `--bk-chart-ink`.
- **Text never wears the data colour.** Labels, values, and legends use `--bk-chart-ink` or `--bk-chart-ink-secondary`. The coloured mark beside the text carries identity.

### 9.4 Legend

- Always present for 2+ series. Single series: no legend (the title names it).
- Position: below the panel head, above the chart area.
- Items: coloured mark (line-key for lines: 16px×2px, rect for bars: 10px×10px square) + label in `--bk-chart-ink`, 13px.

### 9.5 Dashed projection line (documented exception)

All chart lines are solid 2px per the mark specs. The **one exception** is the balance projection on Insights: a dashed line meaning "estimate, not data." Pattern: `stroke-dasharray="6 4"`, same colour and weight as a solid line. It is always accompanied by a range band (the confidence interval as a low-opacity polygon).

### 9.6 Chart types in the app

| Chart | Form | Colour job | Direct labels |
|---|---|---|---|
| Balance history | Multi-line, area wash for total | Account colours (teal, amber) + accent for total | End label per line: name + value; no legend box |
| Spending by category | Thin stacked bar + ranked horizontal bars | Categorical (1 colour per category) | Value + percentage on each row |
| Income vs expenses | Grouped bars + dot for net | Semantic: income in `--bk-positive`, expenses in `--bk-chart-ink-secondary`, net dot in `--bk-primary` | Value above each bar |
| Balance projection (Insights) | Dashed line + range band (documented exception) | Accent with range fill | End value |
| Budget allocation (Insights) | Thin segmented bar, 12px | Categorical (needs/wants/saved) | Percentages in adjacent text |
| Weekend vs weekday (Insights) | Two bars | Emphasis (accent for weekend, neutral for weekday) | Value above each bar |
| Safety net (Insights) | Meter (horizontal bar) | Semantic (positive fill) | Big number above |
| Expense volatility (Insights) | Line | Accent | End value |
| Financial pulse (Insights) | Sparkline bars + dots | Neutral bars, positive dots for income | None (tooltip) |
| Scenario projection (Sandbox) | Line | Emphasis | End value |

### 9.6 Anti-patterns (never do)

- Dual-axis charts (two y-scales).
- More than 8 categorical hues (fold tail into "Other").
- Recolour-on-filter (colour follows the entity).
- Dashed gridlines (solid hairlines only).
- A number on every data point.
- A border drawn around marks (use the 2px surface gap).
- Chart container that clips the x-axis labels.
- Display/serif font on the hero figure.
- `tabular-nums` on large standalone numbers.
- Donut or pie chart (use ranked bars or thin segmented bar instead).

---

## 10. Page templates

### 10.1 Dashboard

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Dashboard              [All accounts ▾] [< Nov 2026 >]│
│          ├──────────────────────────────────────────────────────────┤
│          │  Total balance                                          │
│          │  24.198,06 €  (hero figure)                             │
│          │  ─────────────────────────────────────────────────────── │
│          │  Income    │ Expenses  │ Net cash  │ Savings │ Exp/inc  │
│          │  +4.263 €  │ −3.167 €  │ +1.096 €  │ 25,7%   │ 74,3%   │
│          │  ↑ +3494%  │ ↑ +89%    │           │ ↑ +102% │ ↓ −94%  │
│          │  ─────────────────────────────────────────────────────── │
│          │  Avg income    │ Avg spending    │ Avg net              │
│          │  4.263 €/mo    │ 3.167 €/mo      │ 1.096 €/mo          │
│          ├──────────────────────────┬───────────────────────────────┤
│          │  [Balance history]      │  [Spending by category]       │
│          │  line chart             │  horizontal bars              │
│          ├──────────────────────────┴───────────────────────────────┤
│          │  [Income vs expenses]                                   │
│          │  grouped bar chart                                      │
│          ├──────────────────────────────────────────────────────────┤
│          │  57 transactions · 01 Nov – 30 Nov 2026                 │
└──────────┴──────────────────────────────────────────────────────────┘
```

### 10.2 Insights

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Insights                                               │
│          ├──────────────────────────────────────────────────────────┤
│          │  [Balance projection]  full-width panel                 │
│          │  Dashed line + range band + end value ~132.222 €        │
│          ├──────────────────────────────────────────────────────────┤
│          │  [Budget allocation]   50/30/20 rule                    │
│          │  Needs/Wants/Saved stats + thin stacked bar + guidance  │
│          ├──────────────────────────┬───────────────────────────────┤
│          │  [Weekend vs weekday]   │  [Safety net]                 │
│          │  2-bar comparison chart │  Big number + meter bar       │
│          │  + totals below         │  + badge (not a gauge)        │
│          ├──────────────────────────┼───────────────────────────────┤
│          │  [Recurring expenses]   │  [Expense volatility]        │
│          │  Simple data table      │  Line chart + end label       │
│          │  (no card-in-card rows) │  Std dev + mean + coefficient │
│          ├──────────────────────────┴───────────────────────────────┤
│          │  [Financial pulse]      full-width sparkline panel      │
│          │  Small vertical bars per day + green dots for income    │
└──────────┴──────────────────────────────────────────────────────────┘
```

### 10.3 Transactions

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Transactions                                           │
│          ├──────────────────────────────────────────────────────────┤
│          │  [Search input]                                         │
│          │  [Categories] [Accounts] [All time] [Amount range]      │
│          │  ┌─────────┬─────────┬─────────┬─────────┐              │
│          │  │ Income  │ Expenses│ Net     │ Largest │  summary     │
│          │  │ +24.896 │ −18.398 │ +6.498  │ 950 €   │  strip      │
│          │  └─────────┴─────────┴─────────┴─────────┘              │
│          │  ┌───────────────────────────────────────────┐           │
│          │  │ Date  │ Description │ Category │  Amount  │  panel    │
│          │  │───────│─────────────│──────────│──────────│           │
│          │  │ ...   │ ...         │ ● ...    │ −26,00 € │          │
│          │  │ ...   │ ...         │ ● ...    │+4.164 €  │          │
│          │  └───────────────────────────────────────────┘           │
│          │  [Previous]  Page 1 of 6  [Next]                        │
└──────────┴──────────────────────────────────────────────────────────┘
```

### 10.4 Sandbox

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Sandbox                                                │
│          ├────────────────────┬─────────────────────────────────────┤
│          │  Scenarios panel   │  Scenario vs baseline panel        │
│          │  ┌──────────────┐ │  Year 1 / Year 5 / Year 10 tiles   │
│          │  │ Select + btns│ ├─────────────────────────────────────┤
│          │  └──────────────┘ │  10-year projection panel           │
│          │  Add rule panel   │  line chart                         │
│          │  ┌──────────────┐ ├─────────────────────────────────────┤
│          │  │ Rule buttons │ │  Safety net badge (full-width)      │
│          │  └──────────────┘ │                                     │
│          │  Rules list / empty│                                    │
└──────────┴────────────────────┴─────────────────────────────────────┘
```

### 10.5 Assistant

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Assistant     [status badge]            [Clear]        │
│          ├──────────────────────────────────────────────────────────┤
│          │                                                         │
│          │  [chat messages area, scrollable]                       │
│          │                                                         │
│          ├──────────────────────────────────────────────────────────┤
│          │  [chat input]                                           │
└──────────┴──────────────────────────────────────────────────────────┘
```

If not configured: single page-level empty state with "Set up your AI provider" title and "Go to Settings" button. No starter chips until the provider is configured.

### 10.6 Settings

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Settings                                               │
│          ├──────────────────────────────────────────────────────────┤
│          │  Bank connection (section heading, on ground)            │
│          │  ┌───────────────────────────────────────────┐           │
│          │  │ Connection status + cookie input + buttons│  panel    │
│          │  └───────────────────────────────────────────┘           │
│          │                                                         │
│          │  Account management (section heading)                   │
│          │  ┌───────────────────────────────────────────┐           │
│          │  │ Account list (Girokonto, Tagesgeld...)   │  panel    │
│          │  └───────────────────────────────────────────┘           │
│          │                                                         │
│          │  AI assistant (section heading)                          │
│          │  ┌───────────────────────────────────────────┐           │
│          │  │ Provider config or empty state            │  panel    │
│          │  └───────────────────────────────────────────┘           │
└──────────┴──────────────────────────────────────────────────────────┘
```

Section headings are on the ground (not in a panel). No repeated panel titles matching the section heading.

### 10.7 Sync history

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ sidebar  │  Sync history                                           │
│          │  Last successful sync 1 min ago                         │
│          ├──────────────────────────────────────────────────────────┤
│          │  ┌───────────────────────────────────────────────┐       │
│          │  │ When │ Institution │ Status │ Accounts │ ...  │ panel │
│          │  │──────│─────────────│────────│──────────│──────│       │
│          │  │ ...  │ demo        │ ● ok   │ 2       │ 298  │       │
│          │  └───────────────────────────────────────────────┘       │
└──────────┴──────────────────────────────────────────────────────────┘
```

---

## 11. Do / don't checklist

### Do

- Use the money format consistently: `+`, `−`, de-emphasised cents.
- Let expenses use the default text colour; reserve red for things needing attention.
- Use the closed type scale (11, 13, 15, 17, 20, 24, 36, 48).
- Keep spacing on the 4px grid.
- Use sentence case for all labels and headings.
- Show one page-level empty state when there is no data at all.
- Use horizontal bars for part-to-whole comparisons (not donut/pie).
- Use semantic colours (positive/neutral/accent) for income vs expenses, not category colours.
- Use de-DE number formatting for percentages: `25,7 %` with space before `%`.
- Use `28 Nov 2026` date format everywhere.
- Show "vs last month" once for the whole stat band.
- De-emphasise cents in stat tiles and hero figures; full-size cents in tables.
- Keep chart marks thin (<=24px bars, 2px lines) with hairline grids.
- Use tabular-nums only where numbers must align vertically.
- Provide explicit signs (+/−) so direction is never colour-alone.
- Keep category colours fixed to their categories regardless of filters.
- Always show a legend for 2+ chart series.
- Use the same panel construction everywhere: `--bk-panel` bg, 1px `--bk-border`, 6px radius.

### Don't

- Don't use gradients, glows, blur, glass, or gradient text.
- Don't add gradient overlays to cards.
- Don't add hover-scale or pulsing animations.
- Don't nest panels inside panels.
- Don't use all-caps tracked labels.
- Don't use font sizes outside the type scale.
- Don't use monospace for data labels.
- Don't paint expenses red.
- Don't show a stack of empty panels — use one page-level empty.
- Don't use a donut or pie chart.
- Don't use a dual-axis chart.
- Don't use colour as the only signal for direction of money.
- Don't use category colours (blue/orange) for income vs expenses charts; use semantic colours.
- Don't use US date format (Nov 28, 2026); use `28 Nov 2026`.
- Don't join metadata strings with middle dots.
- Don't make the inline error a full-colour slab; use panel surface with a negative icon.
- Don't use more than 8 categorical colours in a single chart.
- Don't add "Welcome back" or "Crafted for the future" filler copy.
- Don't repeat a section heading as a panel title.
- Don't use different card constructions on different pages.
- Don't use the decorative logo glow — replace with the solid indigo brand mark.
