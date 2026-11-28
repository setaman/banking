# BanKing Design System — Vivid

Version 2.0 — November 2026

Direction B, refined. Dark-first. Confident colour tied to meaning.

---

## 1. Principles

1. **Numbers first.** The person opens this to read money. Every layout starts there.
2. **Colour has jobs.** One brand violet for the hero and primary actions. Semantic green for income, coral for negative changes. Category colours for identity. Neutral surfaces everywhere else.
3. **Data graphics inside the tile.** A stat value paired with a sparkline, ring, or bar tells more than a number alone. The graphic sits inside the tile, not in a separate chart panel.
4. **Both themes are designed, not derived.** Dark is the default and the daily theme. Light is an equal product, not an afterthought.
5. **States are part of the system.** Empty, loading, error each have one pattern, applied everywhere.
6. **No decoration.** Hierarchy comes from size, weight, colour, and position. Never from effects.

---

## 2. Banned mannerisms

These patterns are forbidden in every screen. A PR reviewer holds this list against every change.

1. A coloured border or bar on one side of a rounded element (nav items, tiles, list rows, callouts, average cells).
2. A section heading followed by a rule line across the page, with or without an icon in front or a pill at the end. Section headings are plain text; secondary information sits beside them as plain secondary text.
3. Pills or badges used for plain meta text ("across 6 months", counts, dates). A badge exists only for status.
4. All-caps or letter-spaced labels; an icon in front of every heading; decorative icon tiles.
5. Gradient text, glow, glass blur, neon, coloured shadows, hover-scale, floating or pulsing animation, entrance fade-and-slide on every block.
6. Tinting a tile just to make it differ from its neighbour; more than one saturated tile per screen (the violet hero is the one).
7. Monospace for labels, meta strings joined with middle dots, arrows appended to link text, numbered markers on things that are not a sequence.

---

## 3. Colour

### 3.1 Surfaces

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--bk-ground` | `#0C0E16` | `#F2F3F7` | Page background |
| `--bk-panel` | `#161822` | `#FFFFFF` | Cards, panels |
| `--bk-panel-alt` | `#1E2030` | `#F0F1F5` | Skeleton fills, alt rows, track fills |
| `--bk-floating` | `#1E2236` | `#FFFFFF` | Popovers, dialogs, toasts |

### 3.2 Text

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-text` | `#EDEFF5` | `#0C0E16` | Primary text, headings, values |
| `--bk-text-secondary` | `#8891A5` | `#565E75` | Labels, descriptions, chart ink |
| `--bk-text-muted` | `#6B7580` | `#78808E` | Captions, timestamps, de-emphasised cents |
| `--bk-text-faint` | `#565E75` | `#8891A5` | 24px+ text only: faint hints |

### 3.3 Borders

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-border` | `#262838` | `#D8DAE0` | Card borders, input borders, table header rule |
| `--bk-border-subtle` | `#1E2030` | `#EDEEF3` | Table row dividers |

### 3.4 Primary accent (violet)

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-primary` | `#9B85FD` | `#6344E0` | Accent text, links, active indicators |
| `--bk-primary-fill` | `#7C5CFC` | `#6344E0` | Button bg, hero bg, filled elements |
| `--bk-primary-hover` | `#6B4AEB` | `#5235C0` | Button hover bg |
| `--bk-primary-fg` | `#FFFFFF` | `#FFFFFF` | Text on primary fill |
| `--bk-primary-subtle` | `rgba(124,92,252,0.08)` | `rgba(99,68,224,0.07)` | Active nav bg, subtle highlights |

### 3.5 Hero

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-hero` | `#7C5CFC` | `#6344E0` | Hero tile background |
| `--bk-hero-fg` | `#FFFFFF` | `#FFFFFF` | Hero text |
| `--bk-hero-muted` | `rgba(255,255,255,0.55)` | `rgba(255,255,255,0.60)` | Hero cents, de-emphasised |

### 3.6 Semantic

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-positive` | `#34D399` | `#047857` | Income values, positive deltas |
| `--bk-positive-bg` | `#0A2318` | `#ECFDF5` | Positive badge bg |
| `--bk-negative` | `#F87171` | `#DC2626` | Negative deltas, things needing attention |
| `--bk-negative-bg` | `#2A1010` | `#FEF2F2` | Negative badge bg |
| `--bk-warning` | `#FBBF24` | `#D97706` | Warnings, demo mode |
| `--bk-warning-bg` | `#231905` | `#FFFBEB` | Warning badge bg |
| `--bk-info` | `#60A5FA` | `#2563EB` | Informational |
| `--bk-info-bg` | `#121D3A` | `#EFF6FF` | Info badge bg |
| `--bk-destructive` | `#EF4444` | `#DC2626` | Destructive actions, errors |

**Critical rule: expenses are NOT red.** Expenses use `--bk-text` (default text colour). Only income gets semantic green. Reserve `--bk-negative` for things that need attention (negative deltas where "down" is bad, errors). Direction of money is always carried by explicit `+` and `−` signs; colour reinforces but never acts alone.

### 3.7 Series colours (income/expense/net charts)

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-income` | `#34D399` | `#047857` | Income bars, sparklines |
| `--bk-expense` | `#F87171` | `#DC2626` | Expense bars, sparklines |
| `--bk-net` | `#9B85FD` | `#6344E0` | Net cash flow, saved |

### 3.8 Category palette

12 categories from `src/lib/stats/categories.ts`. Each has a fixed colour binding that never changes regardless of which categories are visible.

| Slot | Category | Dark | Light |
|---|---|---|---|
| 1 | Groceries | `#06B6D4` | `#0891B2` |
| 2 | Rent | `#EF4444` | `#DC2626` |
| 3 | Bills | `#FBBF24` | `#D97706` |
| 4 | Shopping | `#EC4899` | `#BE185D` |
| 5 | Dining | `#8B5CF6` | `#7C3AED` |
| 6 | Transport | `#22C55E` | `#16A34A` |
| 7 | Entertainment | `#F97316` | `#EA580C` |
| 8 | Healthcare | `#3B82F6` | `#2563EB` |
| 9 | Travel | `#84CC16` | `#65A30D` |
| 10 | Subscriptions | `#D4A56E` | `#A67B4B` |
| -- | Other | `#78716C` | `#57534E` |
| -- | Income | `#34D399` | `#047857` |

CSS tokens: `--bk-cat-1` through `--bk-cat-10`, `--bk-cat-other`, `--bk-cat-income`.

### 3.9 Account colours (balance history)

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bk-account-1` | `#34D399` | `#047857` | First account (Girokonto) |
| `--bk-account-2` | `#38BDF8` | `#0284C7` | Second account (Tagesgeldkonto) |
| `--bk-account-total` | `#7C5CFC` | `#6344E0` | Total balance line |

### 3.10 Chart chrome

| Token | Dark | Light |
|---|---|---|
| `--bk-chart-surface` | `#161822` | `#FFFFFF` |
| `--bk-chart-grid` | `#262838` | `#EDEEF3` |
| `--bk-chart-axis` | `#3A4050` | `#C2C6CC` |
| `--bk-chart-ink` | `#8891A5` | `#565E75` |
| `--bk-chart-ink-secondary` | `#6B7580` | `#78808E` |

### 3.11 Elevation

| Level | Dark | Light | Use |
|---|---|---|---|
| sm | `0 1px 2px rgba(0,0,0,0.25)` | `0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)` | Cards in light theme |
| md | `0 2px 8px rgba(0,0,0,0.35)` | `0 2px 8px rgba(0,0,0,0.07)` | Dropdowns |
| lg | `0 4px 16px rgba(0,0,0,0.45)` | `0 4px 16px rgba(0,0,0,0.10)` | Dialogs, toasts |

Dark panels use border only (no shadow). Light panels use border + sm shadow. Floating elements use border + lg shadow in both themes.

### 3.12 shadcn variable mapping

The CSS maps every token to the shadcn variable names the app already uses:

| shadcn variable | maps to |
|---|---|
| `--background` | `--bk-ground` |
| `--foreground` | `--bk-text` |
| `--card` | `--bk-panel` |
| `--card-foreground` | `--bk-text` |
| `--popover` | `--bk-floating` |
| `--popover-foreground` | `--bk-text` |
| `--primary` | `--bk-primary-fill` |
| `--primary-foreground` | `--bk-primary-fg` |
| `--secondary` | `--bk-panel-alt` |
| `--secondary-foreground` | `--bk-text` |
| `--muted` | `--bk-panel-alt` |
| `--muted-foreground` | `--bk-text-secondary` |
| `--accent` | `--bk-primary-subtle` |
| `--accent-foreground` | `--bk-primary` |
| `--destructive` | `--bk-destructive` |
| `--border` | `--bk-border` |
| `--input` | `--bk-border` |
| `--ring` | `--bk-primary-fill` |
| `--radius` | `12px` |
| `--chart-1..5` | `--bk-cat-1..5` |
| `--sidebar` | `--bk-sidebar-bg` |
| `--sidebar-foreground` | `--bk-sidebar-text` |
| `--sidebar-primary` | `--bk-primary` |
| `--sidebar-accent` | `--bk-sidebar-active-bg` |
| `--sidebar-accent-foreground` | `--bk-sidebar-active-text` |
| `--sidebar-border` | `--bk-sidebar-border` |

---

## 4. Typography

### 4.1 Typefaces

| Family | Role |
|---|---|
| **Sora** | Display, headings, stat values. Geometric with distinctive character. 400-700. |
| **DM Sans** | Body, labels, chart text, tables. Clean geometric, strong tabular figures. 400-600. |

Numbers in table amount columns use **DM Sans** with `font-variant-numeric: tabular-nums lining-nums`. DM Sans has proper tabular figures that align digit-under-digit. Sora is used for standalone display numbers (hero, stats) where proportional figures look natural.

### 4.2 Type scale (closed)

No sizes outside this set.

| Name | Size | Line height | Weight | Font | Use |
|---|---|---|---|---|---|
| hero | 56px | 1.05 | 700 | Sora | Hero figure only |
| display | 36px | 1.1 | 700 | Sora | Available for large displays |
| stat | 28px | 1.15 | 600 | Sora | Stat values, averages |
| title | 24px | 1.2 | 700 | Sora | Page titles |
| subhead | 14px | 1.3 | 600 | Sora | Card titles, section headings |
| body | 14px | 1.5 | 400 | DM Sans | Body text |
| small | 13px | 1.4 | 400-500 | DM Sans | Table cells, secondary text, nav items |
| caption | 12px | 1.4 | 400-500 | DM Sans | Labels, timestamps, meta, change indicators |
| chart | 11px | 1.3 | 400-500 | DM Sans | Chart axis labels, legends |

### 4.3 Case

**Sentence case everywhere.** No all-caps, no tracked labels. The only uppercase text is abbreviations that are natively uppercase (IBAN, etc.).

---

## 5. Money format

One treatment, applied everywhere. Locale: de-DE.

### 5.1 Structure

```
[sign] [integer] [,fractional] [ €]
```

- **Sign**: explicit `+` for income/positive, `−` (U+2212) for expenses/negative. Omitted only for balance amounts that are always positive.
- **Integer**: thousands separated by `.` (German locale). Full font weight of its context.
- **Cents**: at 0.72em of the integer size, weight 400, opacity 0.6 in stat tiles and hero figures. Full size in tables.
- **Currency**: ` €` (space + euro sign), same treatment as cents.

### 5.2 HTML pattern

```html
<span class="bk-stat-value bk-stat-value--income">+4.263<span class="bk-frac">,89 €</span></span>
```

In tables, omit `.bk-frac` and render cents at full size.

### 5.3 Number formatting rules

- **Percentages**: de-DE with space before `%`: `25,7 %`, `+3.494,0 %`.
- **Date format**: `28 Nov 2026` everywhere (day month-name year). No US month-first format.
- **Delta text**: show comparison context ("vs last month") once per stat band, not on each cell.

---

## 6. Spacing & radius

### 6.1 Spacing scale (4px grid)

`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64`

Key uses:
- Card padding: 20px
- Page content padding: 24px top/bottom, 32px sides
- Section gap (between grid rows): 16px
- Grid gap: 16px
- Section heading margin-bottom: 16px

### 6.2 Radius scale

| Token | Value | Use |
|---|---|---|
| `--bk-r-sm` | 8px | Buttons, inputs, badges, nav items, small elements |
| `--bk-r-md` | 12px | Cards, panels, popovers, dialogs |
| `--bk-r-lg` | 16px | Hero tile |

### 6.3 Borders

- Cards: 1px solid `--bk-border`.
- Table header: 1px solid `--bk-border`.
- Table rows: 1px solid `--bk-border-subtle`.
- Sidebar: 1px right border `--bk-sidebar-border`.
- No backdrop-blur anywhere. No gradient overlays.

---

## 7. Components

### 7.1 App shell

**Desktop sidebar** (220px):
- Background: `--bk-sidebar-bg`. Right border: 1px `--bk-sidebar-border`.
- Logo: brand-fill square (8px radius) with "B", followed by "BanKing" in Sora 600 17px.
- Nav items: DM Sans 13.5px 400. Icon 18px + label. 8px padding, 8px radius.
- Active: background `--bk-sidebar-active-bg`, text `--bk-sidebar-active-text`, weight 500. No border-left. No side bar.
- Hover: background `--bk-sidebar-hover-bg`, text `--bk-text`.
- Footer: sync status (green dot + text), "Sync now" button (bordered), divider, demo toggle, theme toggle. Each toggle row: label + switch.

**Mobile bottom tab bar** (shown below 640px):
- 5 tabs: Dashboard, Insights, Transactions, Sandbox, More.
- Each tab: icon 20px + label 10px. Active uses `--bk-primary`. Min touch target 44px.
- Background: `--bk-panel`, border-top 1px `--bk-border`.

### 7.2 Page header

- Title in `title` scale (24px Sora 700), flush left.
- Filters right-aligned: account selector button + period navigator.
- Period: chevron-left button, label (Sora 600 14px), chevron-right button.

### 7.3 Card / panel

- Background: `--bk-panel`. Border: 1px `--bk-border`. Radius: 12px (`--bk-r-md`). Padding: 20px.
- Light theme adds sm shadow.
- Card head: flex row with title (Sora 600 14px) and optional right-aligned meta (12px muted).
- No hover-scale. No backdrop-blur. No gradient overlay.

### 7.4 Hero tile

- One per page. Background: `--bk-hero`. Radius: 16px (`--bk-r-lg`).
- Left 40%: label (DM Sans 500 13px white), value (Sora 700 56px white), cents de-emphasised.
- Right 60%: inline SVG sparkline showing 6-month trend.
- Border: none (transparent border-color to maintain box model).

### 7.5 Stat tile

- Inside a flex row of 5 equal cards.
- Label: DM Sans 500 12px `--bk-text-secondary`.
- Value: Sora 600 28px, tabular-nums. Income in `--bk-positive`, net/saved in `--bk-primary`. Expenses in `--bk-text`.
- Change: 11px, arrow icon + signed percentage. `--bk-stat-change--good` (green) or `--bk-stat-change--bad` (red).
- Visual: bottom area, min 48px height. Contains sparkline, ring, or ratio bar.

### 7.6 Section heading

Plain text only. Never a rule, never a badge.
- Title: Sora 600 14px.
- Meta: DM Sans 400 12px `--bk-text-muted`, beside the title.

### 7.7 Buttons

| Variant | Background | Text | Border |
|---|---|---|---|
| Primary | `--bk-primary-fill` | `--bk-primary-fg` | none |
| Secondary | transparent | `--bk-text` | 1px `--bk-border` |
| Ghost | transparent | `--bk-text-secondary` | none |
| Destructive | `--bk-destructive` | white | none |
| Icon | transparent | `--bk-text-secondary` | none |

Sizes: default (8px 16px padding, 14px text, 8px radius), small (4px 10px, 13px, 8px radius).

### 7.8 Input, textarea, select

- Border: 1px `--bk-border`. Background: `--bk-panel`. Radius: 8px. Padding: 8px 12px. Font: 14px DM Sans.
- Focus: 2px `--bk-primary-fill` outline, offset -1px, border transparent.
- Select: same as input with chevron-down icon at right.

### 7.9 Checkbox

- 18px square, 1.5px border `--bk-border`, 4px radius.
- Checked: `--bk-primary-fill` background, white checkmark.

### 7.10 Switch / toggle

- Track: 36px wide, 20px tall, 10px radius. Off: `--bk-toggle-off`. On: `--bk-primary-fill`.
- Knob: 16px white circle, slides left-right.

### 7.11 Slider

- Track: 4px height, 2px radius, `--bk-panel-alt`.
- Thumb: 16px circle, `--bk-primary-fill` with 2px panel-colour border.

### 7.12 Segmented control

- Container: `--bk-panel-alt` background, 8px radius, 2px padding.
- Buttons: 6px 14px padding, 6px radius, 13px DM Sans 500.
- Active: `--bk-panel` background, `--bk-text`, sm shadow.

### 7.13 Popover / menu

- Background: `--bk-floating`. Border: 1px `--bk-border`. Radius: 12px. Shadow: lg.
- Menu items: 8px 16px padding, 14px. Hover: `--bk-primary-subtle`.
- Separator: 1px `--bk-border`.

### 7.14 Dialog

- Backdrop: rgba(0,0,0,0.5).
- Box: `--bk-floating`, 1px border, 12px radius, lg shadow, max-width 480px, 24px padding.
- Title: Sora 600 17px. Description: 14px secondary. Actions: right-aligned buttons, 8px gap.

### 7.15 Tooltip

- `--bk-floating`, 1px border, 8px radius, md shadow. 8px 12px padding, 12px text. Max-width 220px.

### 7.16 Toast

- Fixed bottom-right. `--bk-floating`, 1px border, 8px radius, lg shadow.
- Icon 18px + text 14px. Icon colour: positive/destructive/info.

### 7.17 Badge / status

A badge exists only for status. Never for plain meta text.

- Padding: 2px 8px. Font: 12px DM Sans 500. Radius: 4px.
- Variants: muted, positive, negative, warning, info. Each uses semantic bg + text pair.

### 7.18 Category marker

- 8px square, 2px radius, filled with the category colour.
- Used in: table category column, chart legends.

### 7.19 Data table

- Font: 13px DM Sans. Inside a card/panel.
- Header: weight 500, `--bk-text-secondary`, bottom border `--bk-border`. Sortable headers show cursor pointer.
- Rows: bottom border `--bk-border-subtle`. Hover: `--bk-panel-alt`.
- Amount column: right-aligned, tabular-nums, weight 500. Income uses `--bk-positive`. Expenses use default text.
- Description: primary line (500) + secondary line (12px muted) stacked.
- Category: dot marker + category name.
- Pagination: centred row, "Previous / Page X of Y / Next" with ghost buttons.

### 7.20 Key-value list

- Rows: flex, label left (13px secondary), value right (13px 500). Bottom border `--bk-border-subtle`.

### 7.21 Form field

- Label: DM Sans 500 14px.
- Help: 12px `--bk-text-muted`.
- Error: 12px `--bk-negative`.
- 4px gap between label, input, help/error.

### 7.22 Empty state

**Page-level** (replaces all page content):
- Centred, 80px top padding. Icon 48px `--bk-text-faint`. Title: 17px Sora 500 secondary. Description: 15px muted, max 400px. Action buttons below.

**Panel-level** (panel has no data for current filters):
- Centred in card, 40px top padding. Icon 32px. Title: 15px 500 secondary. Desc: 13px muted, max 320px. No buttons.

Rule: a page never shows a stack of panel-level empties. When no panels have data, switch to page-level empty.

### 7.23 Skeleton

- `--bk-panel-alt` rectangles, 4px radius. Pulse opacity 1-0.5-1 at 1.5s. Respects `prefers-reduced-motion`.

### 7.24 Inline error

- `--bk-panel` background, 1px border, 8px radius. Icon 18px `--bk-negative` + text. Recovery action buttons below.

### 7.25 Meter

- Track: 8px height, 4px radius, `--bk-panel-alt`. Fill: semantic colour.

### 7.26 Chat messages

- User: `--bk-primary-fill` bg, white text, 12px radius with 4px bottom-right.
- Assistant: `--bk-panel` bg, border, 12px radius with 4px bottom-left.
- Tool activity: inline row, 12px muted text with icon.
- Code: monospace 13px, `--bk-panel-alt` bg, 3px radius.

---

## 8. Chart language (ECharts)

### 8.1 Global config

```js
{
  backgroundColor: 'transparent',
  textStyle: { fontFamily: 'DM Sans, sans-serif', fontSize: 11, color: '--bk-chart-ink-secondary' },
  grid: { left: 48, right: 16, top: 16, bottom: 32, containLabel: false },
}
```

### 8.2 Axis

- Y-axis: show, splitLine `--bk-chart-grid` 1px solid, axisLine hidden, axisTick hidden.
- X-axis: show, axisLine `--bk-chart-axis` 1px, axisTick hidden, axisLabel `--bk-chart-ink-secondary` 11px.
- Y-axis labels: tabular-nums, right-aligned. Round to clean numbers, compact above 10k (10k, 20k).
- Never dual-axis (two y-scales).

### 8.3 Marks

| Mark | Spec |
|---|---|
| Bar / column | max 24px thick. 3px rounded data-end, square at baseline. |
| Line | 2px stroke, round join/cap |
| End-dot | 6-8px diameter, filled with series colour |
| Area fill | Series hue at 12% opacity |
| Gridlines | 1px solid `--bk-chart-grid` |
| Axis / baseline | 1px `--bk-chart-axis` |

### 8.4 Tooltip

```js
{
  backgroundColor: '--bk-floating',
  borderColor: '--bk-border',
  borderWidth: 1,
  textStyle: { fontFamily: 'DM Sans', fontSize: 12, color: '--bk-text' },
  padding: [8, 12],
}
```

### 8.5 Legend

- Always present for 2+ series. Single series: no legend.
- Position: below the card head, above the chart.
- Items: coloured dot (8px circle) + label in `--bk-chart-ink` 11px.

### 8.6 Specific charts

**Balance history** (line chart):
- 3 lines: total (violet 2.5px), account-1 (green 1.5px), account-2 (sky 1.5px).
- Area fill under total: brand gradient at 18% opacity fading to 0.
- End dots on each line. Direct end labels (name + value) replace a legend.

**Spending by category** (donut + legend):
- Donut: 22px stroke width, r=60. Segments sorted by amount descending. 2px gap between segments. Categories below 1% are present but thin.
- Centre text: total amount in Sora 700 20px + "total €" label below.
- Legend: vertical list with dot marker, name, amount (tabular-nums), percentage.

**Income vs expenses** (grouped bars):
- Paired bars per month: income (green) + expense (red). 20px wide, 4px gap.
- Net: solid 2px line + 8px dots connecting centres of bar groups, in `--bk-net`.
- Legend: 3 items (income, expenses, net).
- Clicking a month navigates to that month's transactions.

**Money flow** (Sankey):
- ECharts Sankey series. Income node left, category nodes + "Saved" node right.
- Link opacity: from 35% to 85% (dark), from 20% to 70% (light).
- Category nodes use category colours. "Saved" uses `--bk-primary`.
- Categories below 2% of income fold into "Other" for the Sankey; they remain individually listed in the category legend.
- Labels: left side has "Income" + amount in Sora 600 13px. Right side: category name + amount in DM Sans 11px.

**Monthly average bars:**
- 6 bars per card (Jun-Nov). Bar width 30px, 20px gap. 3px rounded data-end.
- Previous months at 60% opacity, current month at 100%.
- Dashed average line across all bars with "avg" label.

**Stat sparklines:**
- Area fill at 12% opacity + 1.5px line. 6 data points (Jun-Nov).
- No labels, no axis. The card's value and change indicator provide context.

**Savings rate ring:**
- Background track: `--bk-panel-alt` 5px stroke.
- Foreground arc: `--bk-primary-fill` 5px stroke, round cap. Starts at 12 o'clock.
- Centre: value in Sora 700 14px, "%" in DM Sans 9px muted.

**Expense-to-income ratio bar:**
- Background: 8px height, 4px radius, `--bk-panel-alt`.
- Fill: `--bk-expense` colour, same height and radius.
- Marker line: 2px stroke `--bk-text` at fill endpoint, extending 6px above and below.

**Dashed projection line** (Insights only):
- `stroke-dasharray: 6 4`, same colour and weight as a solid line. Always accompanied by a confidence range band (semi-transparent polygon).

### 8.7 Edge cases

| Case | Behaviour |
|---|---|
| Spending > income (net is negative) | "Saved" band in Sankey disappears. Net value and sparkline show negative in `--bk-text` (not red). Savings rate shows 0,0 %. |
| No income in a period | Expense-to-income shows "---". Savings rate shows "---". Sankey shows only the expense side. |
| Multi-month selection | Stats show totals for the range. Averages follow the selected period when it spans two or more calendar months; when the selection is a single month or shorter, averages are computed over the six months ending with that month. The heading always states the span in plain text beside the title (for example "Jun to Nov 2026"). The mini bar charts show the months of that span, capped at the most recent 12. |
| Stat sparklines | Always show the six months ending with the selected period's last month. The tile's figure and change indicator are for the selected period itself. |
| More categories than 10 | Fold smallest into "Other" until at most 10 segments remain. |
| Single account | Account filter shows only that account. Balance history shows one line. No legend needed. |
| No data at all | Page-level empty state. No stack of empty panels. |

### 8.8 Chart anti-patterns

- Dual-axis charts.
- More than 10 categorical hues (fold tail into Other).
- Recolour-on-filter (colour follows the entity permanently).
- Dashed gridlines (solid hairlines only).
- A number on every data point.
- Chart container that clips x-axis labels.
- Donut or pie chart for anything other than the spending-by-category panel.

---

## 9. Page templates

### 9.1 Dashboard

```
+----------+----------------------------------------------------------+
| sidebar  |  Dashboard              [All accounts v] [< Nov 2026 >]  |
|          +--------------------------------------+-------------------+
|          |  Total balance           sparkline   | Accounts          |
|          |  24.198,06 €  (hero tile)            | Girokonto 11.698  |
|          |                                      | Tagesgeld 12.500  |
|          +--------------------------------------+-------------------+
|          | Income  | Expenses | Net    | Savings | Exp/Inc          |
|          | +4.263  | -3.167   | +1.096 | 25,7%   | 74,3%            |
|          | spark   | spark    | spark  | ring    | ratio bar        |
|          +----------------------------------------------------------+
|          | Monthly averages  6 months                               |
|          | Avg income 4.149 | Avg spend 3.066 | Avg net 1.083      |
|          | [bars]           | [bars]          | [bars]             |
|          +--------------------------------------+-------------------+
|          | Money flow                           | Spending by cat   |
|          | (Sankey: income -> categories)       | (donut + legend)  |
|          +---------------------------+------------------------------+
|          | Balance history           | Income vs expenses           |
|          | (3-line chart)            | (grouped bars + net)         |
|          +---------------------------+------------------------------+
|          |          57 transactions, 01 Nov - 30 Nov 2026           |
+----------+----------------------------------------------------------+
```

### 9.2 Insights

```
+----------+----------------------------------------------------------+
| sidebar  |  Insights                                                |
|          +----------------------------------------------------------+
|          | Balance projection (full-width panel)                    |
|          | Dashed line + range band + end value                     |
|          +----------------------------------------------------------+
|          | Budget allocation (50/30/20)                             |
|          | Needs/Wants/Saved stats + thin bar + guidance             |
|          +---------------------------+------------------------------+
|          | Weekend vs weekday        | Safety net                   |
|          | 2-bar chart               | Big number + meter           |
|          +---------------------------+------------------------------+
|          | Recurring expenses        | Expense volatility           |
|          | Data table                | Line chart                   |
|          +---------------------------+------------------------------+
|          | Financial pulse (full-width sparkline panel)             |
+----------+----------------------------------------------------------+
```

### 9.3 Transactions

```
+----------+----------------------------------------------------------+
| sidebar  |  Transactions                                            |
|          +----------------------------------------------------------+
|          | [Search] [Categories] [Accounts] [Period] [Amount]       |
|          | Income +24.896 | Expenses -18.398 | Net +6.498 | Max 950|
|          +----------------------------------------------------------+
|          | Date | Description      | Category   | Amount            |
|          |------+------------------+------------+------             |
|          | ...  | ...              | * ...      | -26,00 €          |
|          | ...  | ...              | * ...      | +4.164 €          |
|          |      [Previous]  Page 1 of 6  [Next]                    |
+----------+----------------------------------------------------------+
```

### 9.4 Sandbox

```
+----------+-------------------+--------------------------------------+
| sidebar  | Scenarios panel   | Scenario vs baseline                 |
|          | Select + buttons  | Year 1 / Year 5 / Year 10 tiles     |
|          |                   +--------------------------------------+
|          | Add rule panel    | 10-year projection (line chart)      |
|          | Rule buttons      +--------------------------------------+
|          |                   | Safety net badge (full-width)         |
|          | Rules list / empty|                                      |
+----------+-------------------+--------------------------------------+
```

### 9.5 Assistant

```
+----------+----------------------------------------------------------+
| sidebar  |  Assistant   [status badge]              [Clear]         |
|          +----------------------------------------------------------+
|          | (chat messages area, scrollable)                         |
|          | User:   [primary-fill bg, white text]                    |
|          | Assist: [panel bg, border]                               |
|          | Tool:   [inline muted row]                               |
|          +----------------------------------------------------------+
|          | [chat input]                              [Send]         |
+----------+----------------------------------------------------------+
```

If not configured: single page-level empty state.

### 9.6 Settings

```
+----------+----------------------------------------------------------+
| sidebar  |  Settings                                                |
|          +----------------------------------------------------------+
|          | Bank connection (section heading)                        |
|          | [panel: status + cookie input + buttons]                 |
|          |                                                          |
|          | Account management (section heading)                     |
|          | [panel: account list]                                    |
|          |                                                          |
|          | AI assistant (section heading)                            |
|          | [panel: provider config or empty]                        |
+----------+----------------------------------------------------------+
```

### 9.7 Sync history

```
+----------+----------------------------------------------------------+
| sidebar  |  Sync history                                            |
|          |  Last successful sync 1 min ago                          |
|          +----------------------------------------------------------+
|          | [panel: data table]                                      |
|          | When | Institution | Status | Accounts | Txns            |
+----------+----------------------------------------------------------+
```

### 9.8 Phone layout

All pages stack vertically. Sidebar is hidden, replaced by bottom tab bar (5 tabs). "More" tab opens a sheet with Assistant, Settings, Sync history, plus sync/demo/theme controls.

---

## 10. Motion

| Trigger | Element | Animation | Duration | Easing |
|---|---|---|---|---|
| Data load | Hero balance | Count up 0 to value | 600ms | cubic-bezier(0.16,1,0.3,1) |
| Data load | Sparklines | Draw left to right | 500ms | same |
| Data load | Sankey ribbons | Fade in left to right | 800ms | same |
| Data load | Donut segments | Sweep from 0 | 600ms | same |
| Data load | Average bars | Rise from baseline | 400ms | same |
| Month/filter change | All data | Cross-fade | 300ms | ease |
| Theme switch | Colours | Transition | 250ms | ease |
| Hover on card | Card border | Brighten slightly | 150ms | ease |

**Rules:**
- Nothing on a timer. No floating, pulsing, or breathing animations.
- `prefers-reduced-motion: reduce` disables all animation (instant transitions, 0.7 opacity on skeletons).
- Motion is for data load and user interaction only. No entrance fade-and-slide on page blocks.

---

## 11. Contrast table

| Pair | Surface | Theme | Ratio | Passes |
|---|---|---|---|---|
| `--bk-text` on panel | `#161822` | Dark | 14.2:1 | AAA |
| `--bk-text` on panel | `#FFFFFF` | Light | 19.4:1 | AAA |
| `--bk-text-secondary` on panel | `#161822` | Dark | 5.7:1 | AA |
| `--bk-text-secondary` on panel | `#FFFFFF` | Light | 7.5:1 | AA |
| `--bk-text-muted` on panel | `#161822` | Dark | 4.5:1 | AA |
| `--bk-text-muted` on panel | `#FFFFFF` | Light | 4.9:1 | AA |
| `--bk-primary` on panel | `#161822` | Dark | 6.0:1 | AA |
| `--bk-primary` on panel | `#FFFFFF` | Light | 6.1:1 | AA |
| `--bk-primary-fg` on `--bk-primary-fill` | -- | Dark | 4.4:1 | AA (large text, 14px 500wt buttons) |
| `--bk-primary-fg` on `--bk-primary-fill` | -- | Light | 6.1:1 | AAA |
| `--bk-hero-fg` on hero | `#7C5CFC` | Dark | 4.4:1 | AA (hero label is 13px 500wt; value is 56px) |
| `--bk-hero-fg` on hero | `#6344E0` | Light | 6.1:1 | AAA |
| `--bk-positive` on panel | `#161822` | Dark | 8.8:1 | AAA |
| `--bk-positive` on panel | `#FFFFFF` | Light | 5.5:1 | AA |
| `--bk-negative` on panel | `#161822` | Dark | 5.5:1 | AA |
| `--bk-negative` on panel | `#FFFFFF` | Light | 5.5:1 | AA |

---

## 12. Do / don't checklist

### Do

- Use the money format consistently: explicit `+`/`−`, de-emphasised cents in stats/hero.
- Let expenses use default text colour; reserve red for negative deltas.
- Use the closed type scale (11, 12, 13, 14, 24, 28, 36, 56).
- Keep spacing on the 4px grid.
- Use sentence case for all labels and headings.
- Show one page-level empty state when there is no data at all.
- Use semantic colours (income green, expense coral, net violet) for income/expense charts.
- Use de-DE number formatting: `25,7 %` with space before `%`.
- Use `28 Nov 2026` date format.
- De-emphasise cents in stat tiles and hero figures; full-size cents in tables.
- Keep chart marks thin (max 24px bars, 2px lines).
- Use tabular-nums in table columns, proportional elsewhere.
- Provide explicit signs so direction is never colour-alone.
- Keep category colours fixed to their categories regardless of filters.
- Always show a legend for 2+ chart series.
- Use one panel construction everywhere: `--bk-panel` bg, 1px `--bk-border`, 12px radius.

### Don't

- Don't use a coloured border or bar on one side of a rounded element.
- Don't put a rule line after section headings.
- Don't use pills for plain meta text.
- Don't use all-caps or letter-spacing on labels.
- Don't put an icon in front of every heading.
- Don't use gradient text, glow, blur, or coloured shadows.
- Don't add hover-scale or pulsing animations.
- Don't tint tiles to differentiate them; use one neutral card surface.
- Don't use more than one saturated tile per screen (the hero is the one).
- Don't nest panels inside panels.
- Don't use monospace for data labels.
- Don't paint expenses red.
- Don't show a stack of empty panels.
- Don't use dual-axis charts.
- Don't use colour as the only signal for direction.
- Don't join metadata with middle dots.
- Don't append arrows to link text.
- Don't use US date format.
