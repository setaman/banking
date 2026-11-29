# BanKing Design System — Vivid

Version 2.1 — November 2026

Direction B, refined. Dark-first. Confident colour tied to meaning.

---

## 1. Principles

1. **Numbers first.** The person opens this to read money. Every layout starts there.
2. **Colour has jobs.** One brand violet for the hero and primary actions. Semantic green for income, coral for negative changes. Category colours for identity. Neutral surfaces everywhere else.
3. **Data graphics inside the tile.** A stat value paired with a sparkline, small columns, or a bar tells more than a number alone. The graphic sits inside the tile, not in a separate chart panel.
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
| `--bk-expense` | `#F87171` | `#DC2626` | Legacy alias of `--bk-negative`. Not used for spending marks (see below) |
| `--bk-spend` | `#8891A5` | `#78808E` | Spending as a quantity: expense sparkline, spending average bars, expense columns, expense-to-income fill |
| `--bk-net` | `#9B85FD` | `#6344E0` | Net cash flow, saved |

**Red means worse, nothing else.** Spending is not bad in itself, so spending marks use the neutral `--bk-spend` (same values as chart ink). `--bk-negative` appears only on a change for the worse (a "bad" change indicator) or a worse state (spending above income, a negative month in net bars, a negative savings rate). Category colours (Rent is red) are identity, not judgement, and are unaffected.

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

- **Percentages**: de-DE with space before `%`: `25,7 %`, `+3,0 %`. Changes follow §5.4.
- **Date format**: `28 Nov 2026` everywhere (day month-name year). No US month-first format.
- **Delta text**: every change indicator ends with a short comparison context in muted text, "vs Oct". (A band-level caption gets separated from the tiles when the row reflows to 3+2 or 2 columns, so the context stays on each tile.)

### 5.4 Change indicators (period deltas)

One rule for every "vs previous period" figure (stat tiles, hero):

| Figure | Shown as | Example |
|---|---|---|
| Amount, normal case | Signed % change, 1 decimal | `+3,0 % vs Oct` |
| Amount, previous value under 100 € (absolute), or the sign flipped, or the % beyond ±999 % | Signed absolute change in €, no cents | `+1.036 € vs Oct` |
| Rate (savings rate, expense-to-income) | Signed percentage points, 1 decimal, `pp` | `+24,2 pp vs Oct` |
| No previous data (first month, new account) | No indicator; the 16px line stays reserved so tiles keep one rhythm | – |
| Change under 0,05 (absolute) | `±0,0 %` in muted text, no arrow | `±0,0 % vs Oct` |

- Colour follows meaning, not the sign: income, net, savings rate up = good (`--bk-positive`); expenses, expense-to-income up = bad (`--bk-negative`). Down reverses this.
- An arrow (up/down chevron) and the sign always accompany the colour.
- The previous period has the same length as the selected period (Nov compares with Oct).
- The hero states its comparison point as a date: `+1.096,84 € (+4,7 %) vs 31 Oct 2026`.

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

**Mobile bottom tab bar** (shown at 640px and below; replaces the sidebar):
- 5 tabs: Dashboard, Insights, Transactions, Sandbox, More.
- Each tab: icon 20px + label DM Sans 500 11px (never smaller). Active uses `--bk-primary`. Touch target min 48px tall, 56px wide.
- Background: `--bk-panel`, border-top 1px `--bk-border`, bottom padding includes `env(safe-area-inset-bottom)`.
- Placement: in flow as the last child of the app shell with `position: sticky; bottom: 0`. It stays reachable while scrolling, and because it takes its own space at the end of the page it never covers the last content (no fixed bar with guessed padding).

### 7.2 Page header

- Title in `title` scale (24px Sora 700), flush left.
- Filters right-aligned: account selector button + period navigator.
- Period: chevron-left button, label (Sora 600 14px), chevron-right button.

### 7.3 Card / panel

- Background: `--bk-panel`. Border: 1px `--bk-border`. Radius: 12px (`--bk-r-md`). Padding: 20px.
- Light theme adds sm shadow.
- Card head: flex row with title (Sora 600 14px) and optional right-aligned meta (12px muted).
- **Row alignment:** cards in one grid row always end at the same height (`align-items: stretch`). A chart card (`.bk-card--fill`) is a flex column whose chart area (`.bk-chart-fill`, min 220px, 200px on phone) takes the remaining height, and the chart is drawn at that measured size. No card in a row has dead space below its content.
- No hover-scale. No backdrop-blur. No gradient overlay.

### 7.4 Hero tile

- One per page. Background: `--bk-hero`. Radius: 16px (`--bk-r-lg`).
- Left (content width): label (DM Sans 500 13px white), value (Sora 700 56px white, cents at 0.57em in `--bk-hero-muted`), then two lines of context:
  - Change vs the previous month end, amount and % (rule §5.4), with the comparison date: `+1.096,84 € (+4,7 %) vs 31 Oct 2026` (DM Sans 500 13px white; "vs …" in hero-muted).
  - Change over the sparkline span: `+4.718,56 € since 30 Jun 2026` (12px hero-muted).
- Right (remaining width, min 200px): month-end balance sparkline, 6 months, with month labels below (11px hero-muted) and an end dot. **No end-value label**: the figure on the left already states it.
- Below 560px hero width the sparkline moves under the figures (96px tall); below 400px the value steps down to the display size (36px).
- Border: none (transparent border-color to maintain box model).

### 7.5 Stat tile

- Inside `.bk-stats-row`, a CSS grid: 5 equal columns on desktop, 3+2 on tablet (6-column grid, tiles 1-3 span 2, tiles 4-5 span 3), 2 columns on phone (tile 5 spans both).
- Label: DM Sans 500 12px `--bk-text-secondary`.
- Value: Sora 600 28px, tabular-nums, `white-space: nowrap`. Income in `--bk-positive`, net/saved in `--bk-primary`. Expenses in `--bk-text` with `−` (U+2212). Each tile is a size container; below 176px of content width the value steps down to 24px (next size in the closed scale), so figures never overflow or clip.
- Change: 11px, arrow + signed value + muted "vs Oct", following §5.4.
- **Graphic slot:** exactly 64px tall, full tile width, pinned to the tile bottom; same slot in all five tiles so the row reads as one rhythm. Graphics never repeat the tile's figure.

| Tile | Graphic in the slot |
|---|---|
| Income | 6-month sparkline, `--bk-income` |
| Expenses | 6-month sparkline, `--bk-spend` (neutral) |
| Net cash flow | 6-month sparkline, `--bk-net` |
| Savings rate | 6 monthly columns, zero baseline, `--bk-net` (previous months 60 %, current 100 %). No ring, no centre number |
| Expense-to-income | Ratio bar (bottom-aligned in the slot) + six-month average marker and label, axis labels "0 %" / "100 % of income" |

### 7.6 Section heading

Plain text only. Never a rule, never a badge.
- Title: Sora 600 14px.
- Meta: DM Sans 400 12px `--bk-text-muted`, beside the title. States the span in words ("Jun to Nov 2026"), not a count.

### 7.6a Monthly average card

- Label (12px muted), value (stat size, cents de-emphasised), then a mini column chart 84px tall at full card width.
- Columns: one per month, zero baseline drawn as a 1px axis line, scale 0 to the larger of max value and average (+6 % headroom). Near-equal heights are an honest result when months are similar; never crop the baseline to exaggerate.
- Month labels under every column ("Jun" … "Nov", 11px chart ink; current month in `--bk-text` 500).
- Average: dashed 1.5px line in `--bk-text` across the columns, labelled "avg" in DM Sans 500 11px in a 30px right gutter reserved for it (never clipped, never over a column).
- Colours: income `--bk-income`, spending `--bk-spend`, net `--bk-net`; previous months 60 %, current month 100 %. A negative net month drops below the baseline in `--bk-negative`.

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
- **Y-axis domain:** step = nice step for (max − min) / 4 (1, 2, 2,5 or 5 × 10ⁿ). Min = largest step multiple at or below (min − 5 % of range); max = smallest step multiple at or above the max. Zero is included only when the lowest balance is within one step of zero or negative. (Demo: 5k to 25k, not 0 to 30k.)
- **No area fill** when the axis does not start at zero (an area implies a zero baseline).
- End dots on each line. Direct end labels (name + rounded value, `Total 24.198 €`) to the right of the plot, 118px reserved.
- **Label collision:** end labels keep at least 14px between baselines; overlapping labels are pushed apart around their mean, and a 1px `--bk-chart-axis` leader joins a label moved more than 3px from its dot.
- When the plot would be narrower than 240px with labels reserved (phone, narrow cards), end labels are dropped and a legend with values (`Total 24.198 €`) sits under the card head instead.

**Spending by category** (donut + legend):
- Groups come from the shared grouping rule (§8.6a), identical to the Sankey.
- Donut: 22px stroke width, r=60, 160px. Segments in group order. 2px gap between segments.
- Centre text: total in Sora 700 20px (`3.167 €`) + "spent" below. The total appears **only** in the centre; the card subtitle states the period ("November 2026").
- Legend: dot marker, name, amount (tabular-nums), integer percentage. The Other row carries a muted 11px line listing what it includes ("Includes Entertainment 29,99 €, Healthcare 23,98 €"), so folding loses no information.
- Card at 520px or wider (tablet): donut left, legend right in 2 columns. Narrower: donut above, legend in 1 column.

**Income vs expenses** (grouped bars):
- Paired bars per month: income (`--bk-income`) + expenses (`--bk-spend`, neutral). Max 20px wide (30 % of the month slot, min 8px), 4px gap. Rounded data end, square baseline.
- Y-axis from 0 (bars need a zero baseline); goes below 0 only if a net value is negative.
- Net: solid 2px line + 8px dots connecting centres of bar groups, in `--bk-net`.
- Legend: 3 items (income, expenses, net).
- Clicking a month navigates to that month's transactions.

**Money flow** (Sankey):
- ECharts Sankey series. Income node left, category nodes + "Saved" node right.
- Link opacity: from 35% to 85% (dark), from 20% to 70% (light).
- Category nodes use category colours. "Saved" uses `--bk-primary`. Nodes come from the shared grouping rule (§8.6a), so every amount equals the legend amount (Other 300,29 € in both).
- Drawn at the card's measured size (fills the card height in its row); text stays 11px at every width, never scaled with the SVG.
- Labels: left "Income" in Sora 600 13px + amount 11px. Right: name + amount in DM Sans 11px (136px reserved). Right labels keep 14px between baselines; crowded small nodes push their labels down/up (collision pass), never overlap. "Saved" label: amount + "25,7 % of income".
- **Phone / cards narrower than 520px:** the Sankey is replaced by one stacked bar (16px, full width): "Income 4.263,89 €" above, segments in group order and category colours, then "Spent 3.167,05 € (74,3 %)" left and "Saved 1.096,84 € (25,7 %)" right. Category amounts are read from the category legend directly below; a note says the colours match it.

**Monthly average bars:** see §7.6a (zero baseline, month labels, labelled average line, bars across the full card width minus the 30px label gutter).

**Stat sparklines:**
- 64px slot, full width. Area fill at 12% opacity + 1.5px line + 3px end dot. 6 data points (Jun-Nov).
- Domain min..max with 10 % padding (no axis, so no baseline is implied). No labels.

**Savings-rate columns** (replaces the ring, which repeated the figure):
- 6 columns filling the 64px slot, 6px gaps, zero baseline, top = max rounded up to 10 %.
- `--bk-net`, previous months 60 %, current 100 %. A rate of 0 or below shows a 2px stub (negative in `--bk-negative`).

**Expense-to-income ratio bar:**
- Track: 8px height, 4px radius, `--bk-panel-alt`, full slot width, bottom-aligned with axis labels "0 %" and "100 % of income" (11px).
- Fill: `--bk-spend` (neutral) to the current ratio. Above 100 % (spending exceeds income) the fill turns `--bk-negative`: that is the worse state.
- Marker: 2px `--bk-text` line at the six-month average, 6px beyond the track, labelled "6-month avg 73,9 %" (11px, 500) above it.

#### 8.6a Shared category grouping (Sankey, donut, legend, phone stacked bar)

One function produces the groups for every category graphic on a page:
1. Start from the period's spending by category.
2. Every category below **2 % of the period's total spending** folds into **Other** (together with the real "Other" category).
3. If more than 10 groups remain, fold the smallest into Other until 10 remain.
4. Sort by amount descending; **Other is always last**.
5. Percentages are of total spending, rounded to integers in the legend.
The Other group keeps the list of what it includes for the legend note. No chart may group differently.

**Dashed projection line** (Insights only):
- `stroke-dasharray: 6 4`, same colour and weight as a solid line. Always accompanied by a confidence range band (semi-transparent polygon).

### 8.7 Edge cases

| Case | Behaviour |
|---|---|
| Spending > income (net is negative) | "Saved" band in Sankey disappears. Net value and sparkline show negative in `--bk-text` with `−`. Savings rate shows its (negative) value; its column is a `--bk-negative` stub. Expense-to-income fill turns `--bk-negative` (worse state). |
| Previous period tiny, zero, sign-flipped or missing | Change indicator follows §5.4: absolute € change when the previous value is under 100 €, the sign flipped or the % is beyond ±999 %; pp for rates; no indicator without previous data. Never print "+3.494,0 %". |
| Previous period value very close to current | `±0,0 %` muted, no arrow, no colour. |
| Small categories | Shared grouping rule §8.6a: below 2 % of spending folds into Other in every category graphic, listed in the legend note. |
| Balance lines far from zero | Non-zero y-min per §8.6 balance rules; no area fill. |
| Colliding end labels / Sankey labels | Collision pass (min 14px between baselines) with leader lines; legend fallback when the plot is under 240px. |
| Narrow container | Charts redraw at their measured width; text never drops below 11px. Sankey → stacked bar below 520px card width. |
| No income in a period | Expense-to-income shows "---". Savings rate shows "---". Sankey shows only the expense side. |
| Multi-month selection | Stats show totals for the range. Averages follow the selected period when it spans two or more calendar months; when the selection is a single month or shorter, averages are computed over the six months ending with that month. The heading always states the span in plain text beside the title (for example "Jun to Nov 2026"). The mini bar charts show the months of that span, capped at the most recent 12. |
| Stat sparklines | Always show the six months ending with the selected period's last month. The tile's figure and change indicator are for the selected period itself. |
| More categories than 10 | Covered by §8.6a step 3. |
| Single account | Account filter shows only that account. Balance history shows one line. No legend needed. |
| No data at all | Page-level empty state. No stack of empty panels. |

### 8.8 Chart anti-patterns

- Dual-axis charts.
- More than 10 categorical hues (fold tail into Other).
- Recolour-on-filter (colour follows the entity permanently).
- Dashed gridlines (solid hairlines only).
- A number on every data point.
- Chart container that clips x-axis labels.
- Scaling a whole SVG (viewBox) to fit a narrow card so its text shrinks below 11px. Redraw at the measured size instead.
- Repeating a figure inside its own graphic (number in a ring that sits under the same number, end label on a sparkline next to the hero value, total in both subtitle and donut centre).
- Red on anything that did not get worse.
- Donut or pie chart for anything other than the spending-by-category panel.

---

## 9. Page templates

### 9.1 Dashboard

Desktop (viewport 1280px and wider; content max 1120px):

```
+----------+----------------------------------------------------------+
| sidebar  |  Dashboard              [All accounts v] [< Nov 2026 >]  |
|          +--------------------------------------+-------------------+
|          | Total balance        spark Jun..Nov  | Accounts          |
|          | 24.198,06 €                          | Girokonto 11.698  |
|          | +1.096,84 € (+4,7 %) vs 31 Oct 2026  | Tagesgeld 12.500  |
|          | +4.718,56 € since 30 Jun 2026        |                   |
|          +--------------------------------------+-------------------+
|          | Income  | Expenses | Net     | Savings  | Exp/Inc        |
|          | +4.263  | -3.167   | +1.096  | 25,7 %   | 74,3 %         |
|          | +3,0 %  | -22,4 %  | +1.036 €| +24,2 pp | -24,2 pp       |
|          | [spark] | [spark]  | [spark] | [cols]   | [ratio bar]    |  <- 64px slots
|          +----------------------------------------------------------+
|          | Monthly averages  Jun to Nov 2026                        |
|          | Avg income 4.149 | Avg spend 3.066 | Avg net 1.083      |
|          | [bars+months+avg]| [bars+months]   | [bars+months]      |
|          +--------------------------------------+-------------------+
|          | Money flow (8/12)                    | Spending by cat   |
|          | Sankey fills the row height          | (4/12) donut +    |
|          |                                      | legend + Other    |
|          +---------------------------+------------------------------+
|          | Balance history (7/12)    | Income vs expenses (5/12)    |
|          | 5k..25k, end labels       | grouped columns + net        |
|          +---------------------------+------------------------------+
|          |       57 transactions from 1 Nov 2026 to 28 Nov 2026     |
+----------+----------------------------------------------------------+
```

Every row's cards end at the same height (§7.3).

Tablet (641-1279px): sidebar stays. Hero and Accounts each full width (accounts in 2 columns). Stat row 3+2. Averages stay 3 across. Money flow full width, Spending by category full width (donut left, 2-column legend). Balance history 7/12 + Income vs expenses 5/12. Use `.bk-md-span-12` on cards that go full width.

### 9.1a Dashboard on phone (640px and below)

```
+------------------------------+
| Dashboard                    |
| [All accounts v] [< Nov 26 >]|
| +--------------------------+ |
| | Total balance            | |
| | 24.198,06 €              | |
| | +1.096,84 € (+4,7 %) ... | |
| | [sparkline, full width]  | |
| +--------------------------+ |
| | Accounts (stacked)       | |
| +------------+-------------+ |
| | Income     | Expenses    | |
| | Net        | Savings     | |
| | Expense-to-income (2 col)| |
| +--------------------------+ |
| Monthly averages             |
| | Avg income  (full width) | |
| | Avg spending             | |
| | Avg net                  | |
| | Money flow: stacked bar  | |
| | Spending by category     | |
| | Balance history (legend) | |
| | Income vs expenses       | |
|  57 transactions ...         |
+------------------------------+
| Dash | Ins | Tx | Sand | More|  <- sticky, in flow
+------------------------------+
```

- One column, 16px page gutter, 12px gaps, 16px card padding (hero 20px). No horizontal scroll.
- Sidebar hidden; bottom tab bar per §7.1 (sticky, in flow, never covering content).
- Stat tiles 2 across, values step to 24px where needed; the expense-to-income tile spans both columns.
- All charts full width at their real size with 11px text. Sankey replaced by the stacked bar (§8.6). Balance history uses the value legend instead of end labels.
- Nothing is dropped: every figure from the desktop page is present.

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

All pages stack vertically (see §9.1a for the dashboard as the reference). Sidebar is hidden, replaced by the bottom tab bar (5 tabs, §7.1). "More" tab opens a sheet with Assistant, Settings, Sync history, plus sync/demo/theme controls.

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
- Let expenses use default text colour with `−`; spending marks use neutral `--bk-spend`; reserve red for a change for the worse or a worse state.
- Follow the change-indicator rule (§5.4): % normally, absolute € when the previous value is under 100 €, the sign flipped or the % exceeds 999 %, pp for rates, nothing without previous data; "vs Oct" on each indicator.
- Group categories with the one shared rule (§8.6a) so Sankey, donut and legend show the same amounts.
- Give every stat tile the same 64px full-width graphic slot.
- Start column charts at zero; give balance line charts a clean non-zero minimum and no area fill.
- Align card bottoms within each row; let chart areas fill the row height.
- Draw charts at their measured size; keep all text at 11px or larger at every breakpoint.
- Check desktop 1440, tablet 1024 and phone 390 in both themes: no horizontal scroll, no clipped figures, no overlapping labels.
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
- Don't paint expenses red, and don't use red for anything that did not get worse.
- Don't repeat a figure inside its own graphic (ring centre, sparkline end label, total in subtitle and donut centre).
- Don't print percentage changes above 999 % or against a near-zero previous value.
- Don't scale an SVG down so its text shrinks; don't let a fixed bar cover content.
- Don't show a stack of empty panels.
- Don't use dual-axis charts.
- Don't use colour as the only signal for direction.
- Don't join metadata with middle dots.
- Don't append arrows to link text.
- Don't use US date format.
