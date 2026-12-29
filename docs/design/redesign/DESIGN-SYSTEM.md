# BanKing Design System — Vivid

Version 2.2 — November 2026

Direction B, refined. Dark-first. Confident colour tied to meaning.

Changes in 2.2: page templates for Insights, Transactions, Sandbox, Assistant, Settings and Sync history (§9.2–§9.8); new components §7.27–§7.56 and amendments to §7.2, §7.7, §7.11, §7.13, §7.16–§7.22, §7.24–§7.26; the complete-months data rule (§5.5, §8.7); system monospace token (§4.1); loading ring (§10); engineering notes (§13).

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
5. Gradient text, glow, glass blur, neon, coloured shadows, hover-scale, floating or pulsing animation, typing dots, a blinking cursor, entrance fade-and-slide on every block.
6. Tinting a tile just to make it differ from its neighbour; more than one saturated tile per screen (the violet hero is the one).
7. Monospace for labels, meta strings joined with middle dots, arrows appended to link text, numbered markers on things that are not a sequence.
8. Gauges, dials and rings for a single figure: a gauge that prints its number twice (on the dial and beside it), glowing or gradient gauges, speedometer arcs. Use the zone meter (§7.49).
9. A list or table inside a card with its own scrollbar (inner scroll), or a list capped at an arbitrary row count without a way to see the rest. Show all rows, or paginate.
10. Sparkle, robot or avatar tiles in front of AI answers; type pills on list rows ("Investment", "One-time"); a bordered box nested inside a bordered card.
11. Encoding a data distinction with `opacity` below 1 on a primary mark (past months, weekdays, in-range bars). `opacity` is the disabled signal; a quieter mark uses its series' `*-soft` token. Transparency is allowed only for a wash that is not a mark: an area under a sparkline, a range band.

---

## 3. Colour

### 3.1 Surfaces

| Token            | Dark (default) | Light     | Role                                  |
| ---------------- | -------------- | --------- | ------------------------------------- |
| `--bk-ground`    | `#0C0E16`      | `#F2F3F7` | Page background                       |
| `--bk-panel`     | `#161822`      | `#FFFFFF` | Cards, panels                         |
| `--bk-panel-alt` | `#1E2030`      | `#F0F1F5` | Skeleton fills, alt rows, track fills |
| `--bk-floating`  | `#1E2236`      | `#FFFFFF` | Popovers, dialogs, toasts             |

### 3.2 Text

| Token                 | Dark      | Light     | Use                                       |
| --------------------- | --------- | --------- | ----------------------------------------- |
| `--bk-text`           | `#EDEFF5` | `#0C0E16` | Primary text, headings, values            |
| `--bk-text-secondary` | `#8891A5` | `#565E75` | Labels, descriptions, chart ink           |
| `--bk-text-muted`     | `#6B7580` | `#78808E` | Captions, timestamps, de-emphasised cents |
| `--bk-text-faint`     | `#565E75` | `#8891A5` | 24px+ text only: faint hints              |

### 3.3 Borders

| Token                | Dark      | Light     | Use                                            |
| -------------------- | --------- | --------- | ---------------------------------------------- |
| `--bk-border`        | `#262838` | `#D8DAE0` | Card borders, input borders, table header rule |
| `--bk-border-subtle` | `#1E2030` | `#EDEEF3` | Table row dividers                             |

### 3.4 Primary accent (violet)

| Token                 | Dark                    | Light                  | Use                                   |
| --------------------- | ----------------------- | ---------------------- | ------------------------------------- |
| `--bk-primary`        | `#9B85FD`               | `#6344E0`              | Accent text, links, active indicators |
| `--bk-primary-fill`   | `#7C5CFC`               | `#6344E0`              | Button bg, hero bg, filled elements   |
| `--bk-primary-hover`  | `#6B4AEB`               | `#5235C0`              | Button hover bg                       |
| `--bk-primary-fg`     | `#FFFFFF`               | `#FFFFFF`              | Text on primary fill                  |
| `--bk-primary-subtle` | `rgba(124,92,252,0.08)` | `rgba(99,68,224,0.07)` | Active nav bg, subtle highlights      |

### 3.5 Hero

| Token             | Dark                     | Light                    | Use                       |
| ----------------- | ------------------------ | ------------------------ | ------------------------- |
| `--bk-hero`       | `#7C5CFC`                | `#6344E0`                | Hero tile background      |
| `--bk-hero-fg`    | `#FFFFFF`                | `#FFFFFF`                | Hero text                 |
| `--bk-hero-muted` | `rgba(255,255,255,0.55)` | `rgba(255,255,255,0.60)` | Hero cents, de-emphasised |

### 3.6 Semantic

| Token              | Dark      | Light     | Use                                       |
| ------------------ | --------- | --------- | ----------------------------------------- |
| `--bk-positive`    | `#34D399` | `#047857` | Income values, positive deltas            |
| `--bk-positive-bg` | `#0A2318` | `#ECFDF5` | Positive badge bg                         |
| `--bk-negative`    | `#F87171` | `#DC2626` | Negative deltas, things needing attention |
| `--bk-negative-bg` | `#2A1010` | `#FEF2F2` | Negative badge bg                         |
| `--bk-warning`     | `#FBBF24` | `#D97706` | Warnings, demo mode                       |
| `--bk-warning-bg`  | `#231905` | `#FFFBEB` | Warning badge bg                          |
| `--bk-info`        | `#60A5FA` | `#2563EB` | Informational                             |
| `--bk-info-bg`     | `#121D3A` | `#EFF6FF` | Info badge bg                             |
| `--bk-destructive` | `#EF4444` | `#DC2626` | Destructive actions, errors               |

**Critical rule: expenses are NOT red.** Expenses use `--bk-text` (default text colour). Only income gets semantic green. Reserve `--bk-negative` for things that need attention (negative deltas where "down" is bad, errors). Direction of money is always carried by explicit `+` and `−` signs; colour reinforces but never acts alone.

### 3.7 Series colours (income/expense/net charts)

| Token              | Dark      | Light     | Use                                                                                                                                                                            |
| ------------------ | --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--bk-income`      | `#34D399` | `#047857` | Income bars, sparklines                                                                                                                                                        |
| `--bk-expense`     | `#F87171` | `#DC2626` | Legacy alias of `--bk-negative`. Never a spending mark                                                                                                                         |
| `--bk-spend`       | `#67AAED` | `#2266A4` | Spending as a quantity: expense sparkline, spending average bars, expense columns, expense-to-income fill, deviation and weekday and daily-spending bars, Needs/Wants segments |
| `--bk-net`         | `#9B85FD` | `#6344E0` | Net cash flow, saved                                                                                                                                                           |
| `--bk-income-soft` | `#339573` | `#649F86` | The quieter step of income                                                                                                                                                     |
| `--bk-spend-soft`  | `#4E7AAA` | `#6793C1` | The quieter step of spending                                                                                                                                                   |
| `--bk-net-soft`    | `#6F62B5` | `#8A82EE` | The quieter step of net                                                                                                                                                        |

**Three series, three hues, none of them ink.** Income green, spending azure, net violet. Spending carries visibly less chroma than the other two: it is the third voice, not a third shout. `--bk-spend` is deliberately _not_ `--bk-chart-ink`; chart chrome (§3.10) stays achromatic so the marks read as data.

**Red means worse, nothing else.** Spending is not bad in itself, so spending marks use the azure `--bk-spend`. `--bk-negative` appears only on a change for the worse (a "bad" change indicator) or a worse state (spending above income, a negative month in net bars, a negative savings rate). Category colours (Rent is red) are identity, not judgement, and are unaffected.

### 3.8 Category palette

12 categories from `src/lib/stats/categories.ts`. Each has a fixed colour binding that never changes regardless of which categories are visible.

| Slot | Category      | Dark      | Light     |
| ---- | ------------- | --------- | --------- |
| 1    | Groceries     | `#06B6D4` | `#0891B2` |
| 2    | Rent          | `#EF4444` | `#DC2626` |
| 3    | Bills         | `#FBBF24` | `#D97706` |
| 4    | Shopping      | `#EC4899` | `#BE185D` |
| 5    | Dining        | `#8B5CF6` | `#7C3AED` |
| 6    | Transport     | `#22C55E` | `#16A34A` |
| 7    | Entertainment | `#F97316` | `#EA580C` |
| 8    | Healthcare    | `#3B82F6` | `#2563EB` |
| 9    | Travel        | `#84CC16` | `#65A30D` |
| 10   | Subscriptions | `#D4A56E` | `#A67B4B` |
| --   | Other         | `#78716C` | `#57534E` |
| --   | Income        | `#34D399` | `#047857` |

CSS tokens: `--bk-cat-1` through `--bk-cat-10`, `--bk-cat-other`, `--bk-cat-income`.

### 3.9 Account colours (balance history)

| Token                | Dark      | Light     | Use                             |
| -------------------- | --------- | --------- | ------------------------------- |
| `--bk-account-1`     | `#34D399` | `#047857` | First account (Girokonto)       |
| `--bk-account-2`     | `#38BDF8` | `#0284C7` | Second account (Tagesgeldkonto) |
| `--bk-account-total` | `#7C5CFC` | `#6344E0` | Total balance line              |

### 3.10 Chart chrome

| Token                      | Dark      | Light     |
| -------------------------- | --------- | --------- |
| `--bk-chart-surface`       | `#161822` | `#FFFFFF` |
| `--bk-chart-grid`          | `#262838` | `#EDEEF3` |
| `--bk-chart-axis`          | `#3A4050` | `#C2C6CC` |
| `--bk-chart-ink`           | `#8891A5` | `#565E75` |
| `--bk-chart-ink-secondary` | `#6B7580` | `#78808E` |

### 3.11 Elevation

| Level | Dark                          | Light                                                    | Use                  |
| ----- | ----------------------------- | -------------------------------------------------------- | -------------------- |
| sm    | `0 1px 2px rgba(0,0,0,0.25)`  | `0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)` | Cards in light theme |
| md    | `0 2px 8px rgba(0,0,0,0.35)`  | `0 2px 8px rgba(0,0,0,0.07)`                             | Dropdowns            |
| lg    | `0 4px 16px rgba(0,0,0,0.45)` | `0 4px 16px rgba(0,0,0,0.10)`                            | Dialogs, toasts      |

Dark panels use border only (no shadow). Light panels use border + sm shadow. Floating elements use border + lg shadow in both themes.

### 3.12 shadcn variable mapping

The CSS maps every token to the shadcn variable names the app already uses:

| shadcn variable               | maps to                    |
| ----------------------------- | -------------------------- |
| `--background`                | `--bk-ground`              |
| `--foreground`                | `--bk-text`                |
| `--card`                      | `--bk-panel`               |
| `--card-foreground`           | `--bk-text`                |
| `--popover`                   | `--bk-floating`            |
| `--popover-foreground`        | `--bk-text`                |
| `--primary`                   | `--bk-primary-fill`        |
| `--primary-foreground`        | `--bk-primary-fg`          |
| `--secondary`                 | `--bk-panel-alt`           |
| `--secondary-foreground`      | `--bk-text`                |
| `--muted`                     | `--bk-panel-alt`           |
| `--muted-foreground`          | `--bk-text-secondary`      |
| `--accent`                    | `--bk-primary-subtle`      |
| `--accent-foreground`         | `--bk-primary`             |
| `--destructive`               | `--bk-destructive`         |
| `--border`                    | `--bk-border`              |
| `--input`                     | `--bk-border`              |
| `--ring`                      | `--bk-primary-fill`        |
| `--radius`                    | `12px`                     |
| `--chart-1..5`                | `--bk-cat-1..5`            |
| `--sidebar`                   | `--bk-sidebar-bg`          |
| `--sidebar-foreground`        | `--bk-sidebar-text`        |
| `--sidebar-primary`           | `--bk-primary`             |
| `--sidebar-accent`            | `--bk-sidebar-active-bg`   |
| `--sidebar-accent-foreground` | `--bk-sidebar-active-text` |
| `--sidebar-border`            | `--bk-sidebar-border`      |

---

## 4. Typography

### 4.1 Typefaces

| Family               | Role                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Sora**             | Display, headings, stat values. Geometric with distinctive character. 400-700.                                                                               |
| **DM Sans**          | Body, labels, chart text, tables. Clean geometric, strong tabular figures. 400-600.                                                                          |
| **System monospace** | Raw technical values only: code in chat answers, the log box (§7.38), the session cookie field. Never labels or data. Not a web font: DM Mono is not loaded. |

Tokens: `--bk-font-display: 'Sora', sans-serif`, `--bk-font-body: 'DM Sans', sans-serif`, `--bk-font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`.

Numbers in table amount columns use **DM Sans** with `font-variant-numeric: tabular-nums lining-nums`. DM Sans has proper tabular figures that align digit-under-digit. Sora is used for standalone display numbers (hero, stats) where proportional figures look natural.

### 4.2 Type scale (closed)

No sizes outside this set.

| Name    | Size | Line height | Weight  | Font    | Use                                         |
| ------- | ---- | ----------- | ------- | ------- | ------------------------------------------- |
| hero    | 56px | 1.05        | 700     | Sora    | Hero figure only                            |
| display | 36px | 1.1         | 700     | Sora    | Available for large displays                |
| stat    | 28px | 1.15        | 600     | Sora    | Stat values, averages                       |
| title   | 24px | 1.2         | 700     | Sora    | Page titles                                 |
| subhead | 14px | 1.3         | 600     | Sora    | Card titles, section headings               |
| body    | 14px | 1.5         | 400     | DM Sans | Body text                                   |
| small   | 13px | 1.4         | 400-500 | DM Sans | Table cells, secondary text, nav items      |
| caption | 12px | 1.4         | 400-500 | DM Sans | Labels, timestamps, meta, change indicators |
| chart   | 11px | 1.3         | 400-500 | DM Sans | Chart axis labels, legends                  |

**Allowed off-scale sizes (decision, resolves implementation risk R5).** The scale above is closed for everything except these named exceptions, which stay as specified in their components and are allowlisted in `npm run lint:design`:

| Size   | Where                                                                                                         | Spec  |
| ------ | ------------------------------------------------------------------------------------------------------------- | ----- |
| 13.5px | Sidebar nav items (DM Sans 400)                                                                               | §7.1  |
| 15px   | Empty state description (page) and empty state title (in card)                                                | §7.22 |
| 17px   | Logo wordmark (§7.1), dialog title (§7.14), page empty state title (§7.22), empty conversation heading (§9.5) |       |

No other off-scale size is allowed; new ones need a spec change first.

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
- **Date ranges** use an en dash and print each year once (`1–5 Dec 2026`, `6 Sep – 6 Oct 2026`, `6 Dec 2025 – 5 Jan 2026`), through `formatDateRange`. "to" between two dates stays only in full sentences ("18 transactions from 1 Dec 2026 to 5 Dec 2026").

### 5.2 HTML pattern

```html
<span class="bk-stat-value bk-stat-value--income"
  >+4.263<span class="bk-frac">,89 €</span></span
>
```

In tables, omit `.bk-frac` and render cents at full size.

### 5.3 Number formatting rules

- **Percentages**: de-DE with space before `%`: `25,7 %`, `+3,0 %`. Changes follow §5.4.
- **Date format**: `28 Nov 2026` everywhere (day month-name year). No US month-first format.
- **Delta text**: every change indicator ends with a short comparison context in muted text, "vs Oct". (A band-level caption gets separated from the tiles when the row reflows to 3+2 or 2 columns, so the context stays on each tile.)

### 5.4 Change indicators (period deltas)

One rule for every "vs previous period" figure (stat tiles, hero):

| Figure                                                                                     | Shown as                                                                                                                        | Example                          |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Amount, normal case                                                                        | Signed % change, 1 decimal                                                                                                      | `+3,0 % vs Oct`                  |
| Amount, previous value under 100 € (absolute), or the sign flipped, or the % beyond ±999 % | Signed absolute change in €, no cents                                                                                           | `+1.036 € vs Oct`                |
| Rate (savings rate, expense-to-income)                                                     | Signed percentage points, 1 decimal, `pp`                                                                                       | `+24,2 pp vs Oct`                |
| No previous data (first month, new account)                                                | No indicator; the 16px line stays reserved so tiles keep one rhythm                                                             | –                                |
| Change under 0,05 (absolute)                                                               | `±0,0 %` in muted text, no arrow                                                                                                | `±0,0 % vs Oct`                  |
| Previous period has no income (under 1 €)                                                  | Neutral muted note instead of a delta, no arrow, no sign, never coloured. Applies to income, savings rate and expense-to-income | `No income in previous period`   |
| Previous period has no expenses (under 1 €)                                                | Same, for the expenses tile                                                                                                     | `No expenses in previous period` |
| Previous period has neither income nor expenses                                            | Same, for the net tile                                                                                                          | `No activity in previous period` |

- Colour follows meaning, not the sign: income, net, savings rate up = good (`--bk-positive`); expenses, expense-to-income up = bad (`--bk-negative`). Down reverses this.
- An arrow (up/down chevron) and the sign always accompany the colour.
- **Calendar periods compare with the whole previous one, even while unfinished** (client decision, 2026-12-24). A month (also the current month so far) compares with all of the previous month (`vs Nov`); a year (from 1 Jan to 31 Dec or to today) compares with all of the previous calendar year (`vs 2025`).
- **Every other range compares with the preceding range of the same length** (`vs previous period`): "Last 7/30 days", "Last 3/6/12 months" (also when they happen to start on the 1st) and custom ranges. A range reaching past today counts only up to today. "All time" has no comparison.
- The hero states its comparison point as a date: `+1.096,84 € (+4,7 %) vs 31 Oct 2026`.

### 5.5 Averages and spans (complete months)

Every average, baseline, projection and coverage figure uses **complete months only**.

- A month is complete when the data covers it from its first to its last day. A partial first month (the account was connected mid-month) and the incomplete current month are never averaged in.
- The incomplete current month may appear as its own figure (a period total, a column in a monthly chart), never inside an average, deviation, baseline or projection.
- Up to six complete months are used. The span text states the months used, in words: "Jun to Oct 2026". When fewer than six exist the label says how many ("5-month avg").
- Projected and milestone amounts are whole euros with `~` ("~37.877 €"); measured amounts keep cents.
- **Six-month chart windows** (stat sparklines, savings-rate columns) leave out a leading month the data only partly covers (an account connected mid-month would show a lone expense bar and a misleading net), unless that month is the selected one. Income vs expenses and Balance history are not six-month windows: they show exactly the selected period (§9.1), partial edge buckets included and marked.
- The only rolling-window figure is a figure that names its window in days ("last 30 days"); its meta states the dates.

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

| Token       | Value | Use                                                                                      |
| ----------- | ----- | ---------------------------------------------------------------------------------------- |
| `--bk-r-sm` | 8px   | Buttons, inputs, badges, nav items, calendar day cells and selected days, small elements |
| `--bk-r-md` | 12px  | Cards, panels, popovers, dialogs                                                         |
| `--bk-r-lg` | 16px  | Hero tile                                                                                |

### 6.3 Borders

- Cards: 1px solid `--bk-border`.
- Table header: 1px solid `--bk-border`.
- Table rows: 1px solid `--bk-border-subtle`.
- Sidebar: 1px right border `--bk-sidebar-border`.
- No backdrop-blur anywhere. No gradient overlays.

---

## 7. Components

**Cursor.** Every enabled control shows `cursor: pointer`; a disabled control shows `not-allowed`. The rule lives once, in the base layer of `globals.css`. No component sets `cursor: default` on anything clickable.

### 7.1 App shell

**Content column:** `.bk-content` is at most `--bk-content-max` (1120px) wide and centred in the space beside the sidebar (`margin-inline: auto`) on every page. The full-height Assistant page lifts the max width and fills the space.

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
- Filters right-aligned: the account selector button (applies to the whole page). On the dashboard the period control is not in the header: it is the period section heading (§9.1). Elsewhere the period navigator stays right-aligned here.
- **Period navigator.** The period is the control. A label button shows the period's name (Sora 600 14px, chevron-down 14px in `--bk-text-secondary` after it) and opens the picker (§7.57); a chevron-left and a chevron-right button follow it and step one unit. There is no "Change period" label and no verb anywhere in the control: the name of the period is the only text. Hover and open tint the label with `--bk-panel-alt` and darken the caret to `--bk-text`. Beside a period heading the label **is** the heading: it is wrapped in the `<h2>` that the section's `aria-labelledby` points at, and it keeps the subhead size. The exact days covered sit after the stepper as plain 12px `--bk-text-muted` text, and **only when the name does not already state them** (§9.1).
- **Description line** (`.bk-header-desc`, optional): one 13px `--bk-text-secondary` line under the title, max 560px, `--bk-sp-1` above. Used where the page needs one sentence of context (Settings, Sync history, Sandbox). Never a second heading, never a badge.
- **Page-level controls** on the right use the filter-button construction: a menu button (§7.13) such as the Sandbox scenario switcher or the Assistant profile switcher, or one action button (Sync history "Sync now").
- Phone: title and description full width; controls wrap to their own line below, full width when there is only one.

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

| Tile              | Graphic in the slot                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Income            | 6-month sparkline, `--bk-income`                                                                                                    |
| Expenses          | 6-month sparkline, `--bk-spend`                                                                                                     |
| Net cash flow     | 6-month sparkline, `--bk-net`                                                                                                       |
| Savings rate      | 6 monthly columns, zero baseline, `--bk-net` (previous months `--bk-net-soft`, current month `--bk-net`). No ring, no centre number |
| Expense-to-income | Ratio bar (bottom-aligned in the slot) + average marker (complete months, §5.5) and label, axis labels "0 %" / "100 % of income"    |

### 7.6 Section heading

Plain text only. Never a rule, never a badge.

- Title: Sora 600 14px.
- Meta: DM Sans 400 12px `--bk-text-muted`, beside the title. States the span in words ("Jun to Nov 2026"), not a count.

### 7.6a Monthly average card

- Label (12px muted), value (stat size, cents de-emphasised), then a mini column chart 84px tall at full card width.
- Columns: one per month, zero baseline drawn as a 1px axis line, scale 0 to the larger of max value and average (+6 % headroom). Near-equal heights are an honest result when months are similar; never crop the baseline to exaggerate.
- Month labels under every column ("Jun" … "Nov", 11px chart ink; current month in `--bk-text` 500).
- Average: dashed 1.5px line in `--bk-text` across the columns, labelled "avg" in DM Sans 500 11px in a 30px right gutter reserved for it (never clipped, never over a column).
- Colours: income `--bk-income`, spending `--bk-spend`, net `--bk-net`; previous months in each series' `*-soft` token, current month in the series colour. A negative net month drops below the baseline in `--bk-negative`.
- Complete months only (§5.5): the average value and the avg line cover complete months. An incomplete current month keeps its column for comparison but is not part of the average; the section meta names the months averaged ("Jun to Oct 2026 average, Nov so far").

### 7.7 Buttons

| Variant     | Background          | Text                  | Border            |
| ----------- | ------------------- | --------------------- | ----------------- |
| Primary     | `--bk-primary-fill` | `--bk-primary-fg`     | none              |
| Secondary   | transparent         | `--bk-text`           | 1px `--bk-border` |
| Ghost       | transparent         | `--bk-text-secondary` | none              |
| Destructive | `--bk-destructive`  | white                 | none              |
| Icon        | transparent         | `--bk-text-secondary` | none              |

Sizes: default (8px 16px padding, 14px text, 8px radius), small (4px 10px, 13px, 8px radius).

**Disabled** (all variants): opacity 0.45, `cursor: not-allowed`, no hover change; set with `disabled` (or `aria-disabled="true"` when the button must stay focusable to show a tooltip explaining why). A disabled primary keeps its fill at 0.45; it never turns into a different colour. Use disabled only when the reason is visible nearby (a field still empty, "Save the profile to test its connection").

**Text button** (`.bk-text-btn`): no background or border at rest, 13px DM Sans 500 (12px inside chat answers), min-height 28px, padding 0 `--bk-sp-2` with a matching negative margin so the text aligns with the content edge, `--bk-r-sm` radius, optional 14px icon. Tones: `--bk-primary` for actions and navigation ("View sync history", "Show all 10 rows"); `--bk-text-secondary` for toggles ("View data"). Hover: `--bk-panel-alt` background (secondary tone also turns `--bk-text`); a text button rendered as a link (`.bk-link`, an `<a>`) underlines on hover instead (offset 2px). Never an arrow after the text (§2 item 7); a chevron only when it opens or toggles something.

**Destructive text button** (`.bk-btn--danger-text`): text button in `--bk-destructive`, hover `--bk-negative-bg`. For a destructive action placed apart from the main actions (Delete profile at the far left of a form footer, away from Save). It always opens a confirm dialog with a filled destructive button (§7.14).

**Icon button**: minimum target 32px (40px on phone), always an `aria-label`.

**Stop button**: see the composer (§7.44).

### 7.8 Input, textarea, select

- Border: 1px `--bk-border`. Background: `--bk-panel`. Radius: 8px. Padding: 8px 12px. Font: 14px DM Sans.
- Focus: 2px `--bk-primary-fill` outline, offset -1px, border transparent.
- Select: same as input with chevron-down icon at right.

### 7.9 Checkbox

- 18px square, 1.5px border `--bk-border`, 4px radius.
- Checked: `--bk-primary-fill` background, white checkmark.

### 7.10 Switch / toggle

- Track: 36px wide, 20px tall, 10px radius. Off: `--bk-toggle-off`. On: `--bk-primary-fill`.
- Track has no border. Knob: 16px white circle, no shadow, inset 2px on all sides, 16px travel (`translate-x-0` off, `translate-x-4` on).
- Both the track colour and the knob slide use 150ms ease. Disabled: 0.45 opacity, `not-allowed`, colour kept.
- One size only.

### 7.11 Slider

`.bk-range` (prototype `.sbx-range`)

- **Anatomy:** label (13px 500 secondary) and current value (13px 500 `--bk-text`, tabular, right) on one line; the slider; end labels below (11px muted, "−5.000 €" / "+5.000 €"); optional help (12px muted).
- **Track:** 4px height, 2px radius, `--bk-panel-alt`. **Fill:** `--bk-primary-fill` from the start to the thumb; a bipolar slider (negative to positive, such as a monthly change) fills **from the centre** (zero) to the thumb, so the sign of the value reads from the side the fill grows to.
- **Thumb:** 16px circle, `--bk-primary-fill` with 2px `--bk-panel` border.
- **Touch area:** the input is 24px tall (track centred), so the whole strip responds to pointer and touch, not just the 4px track.
- **States:** focus-visible 2px `--bk-primary-fill` outline, offset 2px; disabled 0.45 opacity.
- **Values:** shown in the domain's format (`+250 € a month`, `Feb 2027`, `Year 3 (Nov 2029)`, `7,0 %`), never as a raw number.
- **A11y:** native `input type="range"` with a visible `<label>`; `aria-valuetext` carries the formatted value ("plus 250 euros a month").

### 7.12 Segmented control

- Container: `--bk-panel-alt` background, 8px radius, 2px padding.
- Buttons: 6px 14px padding, 6px radius, 13px DM Sans 500.
- Active: `--bk-panel` background, `--bk-text`, sm shadow.

### 7.13 Popover / menu

- Background: `--bk-floating`. Border: 1px `--bk-border`. Radius: 12px. Shadow: lg.
- Menu items: 8px 16px padding, 14px. Hover: `--bk-primary-subtle`.
- Separator: 1px `--bk-border`.
- Optional caption at the top (12px 500 muted, "AI profile"). Items may carry a second line (12px muted) for a description or model name.
- **Menu button**: the filter-button construction (panel bg, 1px `--bk-border`, `--bk-r-sm`, 13px 500), label in two parts: key in `--bk-text-muted` 400, value in `--bk-text` ("Scenario Car and ETF plan"), chevron. The menu lists choices as `menuitemradio` rows with a `--bk-primary` check on the current one, then a separator and management actions ("Save as new scenario", "Manage profiles"). A destructive item uses `--bk-negative` text and opens a confirm dialog.
- Width 264–288px; kept inside the viewport with a 16px gutter; on phone full width minus 32px. A popover wider than that (the period picker, §7.57) takes `collisionBoundary` = the `.bk-content` column with `collisionPadding` 16, so it never covers the sidebar or the phone tab bar.
- Escape and outside click close; focus moves into the popover on open and returns to its button on close. `aria-haspopup`, `aria-expanded`, `aria-controls` on the button.

### 7.14 Dialog

- Backdrop: rgba(0,0,0,0.5).
- Box: `--bk-floating`, 1px border, 12px radius, lg shadow, max-width 480px, 24px padding.
- Title: Sora 600 17px. Description: 14px secondary. Actions: right-aligned buttons, 8px gap.
- Close control: a §7.7 icon button (`--bk-r-sm`, 32px target) at the top right, `aria-label` "Close".

### 7.15 Tooltip

- `--bk-floating`, 1px border, 8px radius, md shadow. 8px 12px padding, 12px text. Max-width 220px.

### 7.16 Toast

- Fixed bottom-right. `--bk-floating`, 1px border, 8px radius, lg shadow.
- Icon 18px + text 14px. Icon colour: positive/destructive/info.
- May carry one action at the right, a text button ("Undo"), for an action that is reversible for a short time. A toast with Undo stays 6 s; others 4 s.
- Phone: full width minus 32px, placed above the bottom tab bar and above a sticky result bar (§7.42).
- `role="status"` (`aria-live="polite"`).

### 7.17 Badge / status

A badge exists only for status. Never for plain meta text.

- Padding: 2px 8px. Font: 12px DM Sans 500. Radius: 4px.
- Variants: muted, positive, negative, warning, info. Each uses semantic bg + text pair.
- The text always names the state ("Connected", "Sync failed", "Not seen since 12 Nov 2026"); an optional 12px icon (check, x-circle, triangle, spinner) leads it. Colour never carries the state alone.
- A removable filter token is a chip (§7.29), not a badge.

### 7.18 Category marker

- 8px square, 2px radius, filled with the category colour.
- Used in: table category column, chart legends, filter popovers, chips, composition bar legends.
- **Category icon circle** (phone transaction rows only, §7.32): 32px circle, `--bk-panel-alt` fill, the category's 16px stroke icon in the category colour. Not used on desktop tables or anywhere else; desktop always uses the 8px marker.

### 7.19 Data table

- Font: 13px DM Sans. Inside a card/panel.
- Header: weight 500, `--bk-text-secondary`, bottom border `--bk-border`. Sortable headers show cursor pointer.
- Rows: bottom border `--bk-border-subtle`. Hover: `--bk-panel-alt`.
- Amount column: right-aligned, tabular-nums, weight 500. Income uses `--bk-positive`. Expenses use default text.
- Description: primary line (500) + secondary line (12px muted) stacked.
- Category: dot marker + category name.
- Pagination: centred row, "Previous / Page X of Y / Next" with ghost buttons. Hairline `--bk-border-subtle` above; disabled ends at 0.4 opacity; hidden when there is only one page. A variant with the count left ("Showing 12 of 24 runs") and controls right is used where the count is not in the card head.
- **Edge bleed:** a table in a card bleeds to the card edges (negative margin of the card padding) so the row hover spans the card; first and last cells take the card padding.
- **Sortable headers:** the header text is a button inside the `th` with a 14px icon: up/down chevrons in `--bk-text-muted` when inactive, a direction arrow in `--bk-primary` with header text `--bk-text` when active. `aria-sort` on the active `th`. First click sorts dates and amounts descending, text ascending; the next click reverses. Amount sorts by magnitude (absolute value).
- **Narrow cards:** under 600px of card width a table with more than three columns becomes list rows (same data, no horizontal scroll); a "Sort" select in the card head replaces the sortable headers. Transactions use §7.32; other tables use two- or three-line rows that keep every column's value.
- **Detail row:** a row may own a full-width detail row directly under it (a tinted callout, §7.36); the owning row drops its divider so the pair reads as one, and neither row has a hover.
- Compact tables inside cards and answers: §7.47.

### 7.20 Key-value list

- Rows: flex, label left (13px secondary), value right (13px 500). Bottom border `--bk-border-subtle`.
- A value may carry a 12px muted second line (span, date, source). Used as the "facts" block in insight cards (§7.48) and as the narrow form of the connection facts (§7.35).

### 7.21 Form field

- Label: DM Sans 500 14px.
- Help: 12px `--bk-text-muted`.
- Error: 12px `--bk-negative`.
- 4px gap between label, input, help/error.
- Optional fields add "(optional)" to the label in `--bk-text-muted` 400. Required fields carry no asterisk; they use `aria-required="true"`.
- Fields sit in two columns when the form is 600px or wider (`.bk-field-grid`), otherwise one.

### 7.22 Empty state

**Page-level** (replaces all page content):

- Centred, 80px top padding. Icon 48px `--bk-text-faint`. Title: 17px Sora 500 secondary. Description: 15px muted, max 400px. Action buttons below.

**Panel-level** (panel has no data for current filters):

- Centred in card, 40px top padding. Icon 32px. Title: 15px 500 secondary. Desc: 13px muted, max 320px.
- **At most one button, and only when that button is the direct fix**: "Clear all filters" (Transactions), "Add profile" (Settings, no AI profile yet), "Connect your bank", adding a first rule (in the Sandbox the four starter suggestions, §7.45, take this place). Secondary small, or primary when it is the section's only possible action; `--bk-sp-4` above. Otherwise no buttons.
- The card keeps its head (title and count) above the empty state, and the controls that caused it (filters, segmented filter) stay visible.
- An insufficient-history panel keeps the card title and centres in the height its row gives it.

Rule: a page never shows a stack of panel-level empties. When no panels have data, switch to page-level empty.

### 7.23 Skeleton

- `--bk-panel-alt` rectangles, 4px radius. Pulse opacity 1-0.5-1 at 1.5s. Respects `prefers-reduced-motion`.

### 7.24 Inline error

Replaced by the **tinted callout** (§7.36), negative tone: the whole box is tinted with `--bk-negative-bg`, never a bordered box inside a bordered card and never a side bar. The same callout is used when an error stands outside a card (the Assistant dock, an Insights load error in place of the grid). Its title names what went wrong in plain words ("Session expired"); never "Error" alone.

### 7.25 Meter

- Track: 8px height, 4px radius, `--bk-panel-alt`. Fill: semantic colour (progress uses `--bk-primary-fill`).
- Used for progress (sync, "Account 2 of 2") with its text above. Variants: zone meter (§7.49), comparison bars on one scale (§7.56).
- `role="progressbar"` or `role="meter"` with `aria-valuenow`/`aria-valuetext`.

### 7.26 Chat message bubble

`.bk-msg`, `.bk-bubble--user`, `.bk-bubble--assistant` (prototype `.as-msg`, `.as-bubble`)

- **Purpose:** one turn of the Assistant conversation (§9.5). Side and colour say who speaks; there is no avatar.
- **User bubble:** `--bk-primary-fill`, `--bk-primary-fg` 14px/1.5, padding 10px `--bk-sp-4`, radius `--bk-r-md` with 4px bottom-right, right-aligned, max `min(560px, 80%)`, `white-space: pre-wrap`.
- **Assistant bubble:** `--bk-panel`, 1px `--bk-border`, radius `--bk-r-md` with 4px bottom-left, padding `--bk-sp-4` `--bk-sp-5`; light theme adds sm shadow. Fits its text up to 720px; an answer with a chart or evidence takes the full 720px (`--wide`, a size container for its tables).
- **Meta row** under each bubble: time `HH:mm` (12px muted, tabular); answers add a 28px copy icon button that shows a check for 2 s after copying.
- **Prose:** paragraphs 8px apart; bullet and numbered lists with muted markers; bold 600; inline code in `--bk-font-mono` 13px on `--bk-panel-alt`, 3px radius. No headings inside answers.
- **Money in prose** (`.bk-money`): weight 600, `tabular-nums lining-nums`, `nowrap`, de-DE, cents at full size, **unsigned** and in the default text colour: the sentence carries the direction ("you spent 916,48 €"). Tables inside answers are signed (§5).
- **Inside an answer, below hairlines (`--bk-border-subtle`, `--bk-sp-4` above):** an inline chart (head: subhead title + 12px muted meta; 200px tall, drawn at its measured size), compact tables (§7.47), the provenance disclosure (§7.37).
- **States:** in progress (`aria-busy="true"`, live step list §7.46, then streamed text with a solid 2px `--bk-primary` caret that does not blink); stopped ("Stopped", 12px muted, under the bubble; the partial answer stays); interrupted by an error ("Response was interrupted", 14px warning icon + 12px 500 `--bk-warning`).
- **Spacing:** `--bk-sp-6` between messages (`--bk-sp-5` on phone).
- **Phone:** answers full width, padding `--bk-sp-3` `--bk-sp-4`; user bubbles max 85 %; inline charts 180px.
- **A11y:** each message is an `article` labelled with speaker and time; the copy button has `aria-label="Copy answer"` and announces "Copied".

### 7.27 Filter bar

`.bk-filterbar` (prototype `.tx-filters`)

- **Purpose:** narrow a long list (Transactions) with a search and a few filter kinds, and always show what is applied.
- **Anatomy:** one card. Row 1: search input (flex, min 280px, 16px search icon inside at the left, 28px clear button inside at the right once text is entered) followed by filter triggers (§7.28). Row 2, **only while at least one filter applies**: "Filtered by" (12px muted), one chip (§7.29) per applied value, then "Clear all" (ghost small) when there are two or more chips. Nothing is filtered: no row 2 and no empty space.
- **Sizes:** padding `--bk-sp-4`; gap `--bk-sp-2`; search and triggers 36px tall; chip row `--bk-sp-3` below row 1. `overflow: visible` so popovers can leave the card.
- **States:** row 1 wraps; the search takes its own line when space runs out. Filter changes apply immediately (except typed amounts and dates, which apply on Apply or Enter) and reset paging to page 1.
- **Phone:** padding `--bk-sp-3`; search full width, 40px; triggers in a 2 × 2 grid, 40px; chips wrap.
- **A11y:** search has a visible or `aria-label` label ("Search description or counterparty"); the clear button is labelled; the chip row is a labelled group ("Active filters").

### 7.28 Filter trigger

`.bk-filter-trigger` (prototype `.tx-trigger`; built on `.bk-filter-btn`)

- **Purpose:** open one filter kind (Categories, Accounts, Period, Amount) in a popover.
- **Anatomy:** bordered button, label + 14px chevron; multi-selects append the selected count as plain text in `--bk-primary` 600 ("Categories 2"), never a badge.
- **Sizes:** 36px tall (40px on phone), padding 0 `--bk-sp-3`, `--bk-r-sm`, 13px 500, `--bk-text-secondary`.
- **States:** hover and open: `--bk-panel-alt`, `--bk-text`. **Active** (a filter of this kind applies): whole border `--bk-primary`, background `--bk-primary-subtle`, text `--bk-text`. Never a one-sided border.
- **Popover** (§7.13, 288px, padding `--bk-sp-4`): head with title (subhead) and a "Clear" text button. Content patterns: checkbox rows (min 32px: checkbox, optional 8px category marker, name, booking count in 12px muted; options without bookings are muted, not hidden; closed accounts add "(closed)"); **Period** opens the shared date range picker (§7.57, `trigger="filter"`, `commit="apply"`): "All time" first, a `radiogroup` of presets and the calendar for custom dates, Cancel and Apply in a footer; no native date inputs anywhere; two amount fields (§7.40) with help text, Apply and Clear.
- **Phone:** full grid-cell width, label left, chevron right; popover full width minus 32px.
- **A11y:** `aria-haspopup="dialog"`, `aria-expanded`; the count is read in the label ("Categories, 2 selected"); focus moves into the popover, Escape returns it.

### 7.29 Removable chip

`.bk-chip` (prototype `.tx-chip`)

- **Purpose:** show one applied filter value and remove it in one step. A chip is interactive and exists only for filters; a badge (§7.17) is only for status.
- **Anatomy:** optional 8px category marker, text (search term in quotes, category, account, period, amount range "At least 20 €"), 20px remove button with a 12px ×.
- **Sizes:** 28px tall, remove target 32px (40px on phone: 20px visual, padding plus negative margin, fill clipped to the 20px box, chip height unchanged), padding 0 `--bk-sp-1` 0 10px, gap 6px, `--bk-r-sm`, `--bk-panel-alt` fill, 1px `--bk-border`, 12px 500 `--bk-text`, tabular figures. Text truncates with an ellipsis; max width 100 %.
- **States:** remove button hover `--bk-border` background, `--bk-text`.
- **Phone:** chips wrap; unchanged size.
- **A11y:** remove button `aria-label="Remove category Groceries"`; after removal focus moves to the next chip, or to the search field when none is left.

### 7.30 Summary strip

`.bk-summary` (prototype `.tx-summary`)

- **Purpose:** figures that describe a selection rather than a period (the filtered transactions). No change indicator, no graphic slot: a selection has no previous period.
- **Anatomy:** one card, optional head (title + date span as meta). Up to four equal cells: label (12px 500 secondary), value (stat 28px, cents de-emphasised per §5.1, colour per §3.6/§3.7), one note line (12px muted, ellipsis, full text in `title`). Cells are divided by **neutral hairlines** (1px `--bk-border-subtle`); hairlines are never coloured and never sit on the side of a rounded element.
- **Sizes:** cell padding 0 `--bk-sp-5` (outer cells flush); value steps to 24px in cells under 200px.
- **States:** at 601–820px card width the cells form 2 × 2 with a hairline between rows. Zero values show `0,00 €` in `--bk-text-muted` with a note that says why ("No income").
- **Phone:** one column of rows: label and note left, value right (24px), hairline between rows.
- **A11y:** each cell is a `dl` pair (label `dt`, value and note `dd`); signs are explicit.

### 7.31 Category composition bar

`.bk-catbar` (prototype `.tx-catbar`, `.bk-ins-compbar`)

- **Purpose:** show how an amount splits across categories in one line (spending in a filtered set; regular payments). It is a category graphic under §8.6a: groups, order and Other follow the shared grouping rule.
- **Anatomy:** label (12px 500 secondary) with an optional hint at the right (12px muted); a stacked bar; a legend (8px marker, name, amount, integer %); the "Other includes …" note (11px muted).
- **Sizes:** bar 12px tall, 4px radius, 2px gaps, segment min width 2px, track `--bk-panel-alt`. Legend `--bk-sp-3` below, items gap `--bk-sp-1` `--bk-sp-2`.
- **States:** **interactive legend** (Transactions): each item is a toggle button that sets the category filter to its group (Other selects every category it contains); pressing again clears it; pressed = `--bk-primary-subtle` background; other segments dim to 25 %. **Static legend** (Insights): plain items, rounded amounts.
- **Phone:** the legend becomes a one-column list (32px rows: marker and name left, amount and % right); a pressed item shows its name in `--bk-primary`.
- **A11y:** bar is `role="img"` with an `aria-label` listing every group and amount; interactive items use `aria-pressed`.

### 7.32 Phone transaction row and day header

`.bk-txrow`, `.bk-txday` (prototype `.tx-item`, `.tx-day`)

- **Purpose:** the transactions list under 600px of card width (replaces the data table).
- **Anatomy:** category icon circle (§7.18); line 1: description (13px 500, ellipsis) and amount right (13px 500, tabular, sign and colour per §7.19, never red); line 2 (12px muted, ellipsis): counterparty, then the account **only when more than one account has bookings in the result**, then the date **only when the list is not sorted by date** ("REWE Markt, Girokonto, 28 Nov 2026"); category name at the right of line 2.
- **Day header** (only while sorted by date): `--bk-panel-alt` band, padding 6px `--bk-sp-4`, 12px 500 `--bk-text-secondary`: date left, the day's net right in 12px 400 `--bk-text-secondary` (muted text fails contrast on the band).
- **Sizes:** row padding 10px `--bk-sp-4`, gap `--bk-sp-3`, 1px `--bk-border-subtle` dividers; the list bleeds to the card edges.
- **States:** no hover state on touch; rows are not links in this version.
- **A11y:** a `ul` per day with the day header as its labelling heading; amounts carry signs; the icon circle is decorative (`aria-hidden`), the category name is text.

### 7.33 Settings section, panel and rows

`.bk-set-section`, `.bk-set-panel`, `.bk-set-row`, `.bk-set-row--stack`, `.bk-set-head`, `.bk-set-note`

- **Purpose:** a settings section: an intro and one panel of label/control rows.
- **Anatomy:** intro (section title in subhead + one or two sentences, 13px secondary, max 560px) and a panel. The panel is a card with padding 0; content sits in rows that carry their own padding, so dividers run edge to edge. Optional panel head (`.bk-set-head`: card title left, one small action right, "+ Add profile"). Row = text (label 14px 500, description 13px secondary) + control at the right (switch, segmented control, button). A control that needs the full width (textarea, form) stacks under the text (`--stack`). Optional footer note (`.bk-set-note`: 12px muted with a 12px lock icon) for a privacy statement, at most one per panel.
- **Sizes:** row padding `--bk-sp-4` `--bk-sp-5`, gap `--bk-sp-3` `--bk-sp-6`, divider 1px `--bk-border-subtle`; sections `--bk-sp-10` apart (`--bk-sp-8` on phone). Viewport 1280px and wider: intro in a 240px column, panel beside it, gap `--bk-sp-8`; below: intro above panel, gap `--bk-sp-3`.
- **States:** a row's control may be disabled with its reason in the description.
- **Phone:** row sides `--bk-sp-4`; label left and control right where it fits (switch); otherwise the control wraps below (segmented control, buttons).
- **A11y:** each section is a `section` labelled by its title; every control is labelled by its row label (`aria-labelledby`) and described by its description.

### 7.34 Entity row (with inline question and inline form)

`.bk-item`, `.bk-item-decision`, `.bk-item-edit`

- **Purpose:** one thing the person owns (bank account, AI profile) in a settings panel, with its status and actions.
- **Anatomy:** 36px tile (`--bk-panel-alt`, `--bk-r-sm`, 18px icon), title (14px 500) with an optional status badge, meta (13px secondary, commas, no middle dots: "Checking, DE89 •••• •••• 4400"), side actions at the right (buttons with text, or a kebab menu for rare actions).
- **Inline question** (`.bk-item-decision`): a full-width line under the row when the person must decide something about the item ("DKB stopped returning this account. Has it been closed?") with its two buttons. Never hidden in a menu.
- **Inline form** (`.bk-item-edit`): an add or edit form opens in the panel, under its row (edit) or at the end of the list (add), separated by a hairline; no dialog. Footer: help text left, then Cancel (ghost), secondary actions, Save (primary) at the right. A destructive action sits in the form footer at the far left as a destructive text button (§7.7), never next to Save.
- **Sizes:** padding `--bk-sp-4` `--bk-sp-5`, gap `--bk-sp-2` `--bk-sp-3`, dividers 1px `--bk-border-subtle`; question and side actions indent 48px (tile + gap).
- **States:** muted (closed): title in `--bk-text-secondary`, tile at 60 % opacity, muted badge, no strikethrough; warning (needs a decision): warning badge plus the inline question; editing: the row's own actions hide while its form is open; only one form open per panel.
- **Phone / panel under 520px:** the question loses its indent; side actions wrap under the text, indented 48px.
- **A11y:** the list is a `ul`; the form is a labelled `form` that receives focus on open and returns focus to its trigger on Cancel or Save.

### 7.35 Connection status block

`.bk-conn`

- **Purpose:** state of an external connection (the bank) and what to do next.
- **Anatomy:** identity (36px tile, name in Sora 600 14px, subtitle 13px secondary) with the status badge at the right; facts in three columns (label 12px 500 secondary, value 13px 500, optional 12px muted second line); then a progress line (syncing), a tinted callout (failed), and actions (primary small action, then a text link at the right such as "View sync history").
- **Sizes:** facts `--bk-sp-4` below the identity, gap `--bk-sp-3` `--bk-sp-6`; actions `--bk-sp-4` below.
- **States:** not connected, connected, syncing (info badge with loading ring, progress meter §7.25), failed (negative badge; callout with the fix first). Badge text always names the state.
- **Panel under 520px:** facts become a key-value list (§7.20).
- **A11y:** the badge region is `aria-live="polite"` so state changes are announced.

### 7.36 Tinted callout

`.bk-callout`, `.bk-callout--warning`, `.bk-callout--info`

- **Purpose:** a message that belongs to a card or a region: an error with its fix, a warning, a reassurance. The one error pattern (replaces §7.24).
- **Anatomy:** 18px status icon, body (title 14px 500 `--bk-text`, description 13px secondary), optional disclosure ("Technical details" with a log box §7.38), actions (the fix first as primary, then secondary such as "Retry"; a dismiss icon button at the right where the message can be dismissed).
- **Tones:** negative: `--bk-negative-bg`, icon `--bk-negative`; warning: `--bk-warning-bg`, icon `--bk-warning`; info: `--bk-panel-alt`, icon `--bk-info`. The **whole box** is tinted; no border, never a side bar.
- **Sizes:** padding `--bk-sp-3` `--bk-sp-4`, `--bk-r-sm`, gap `--bk-sp-3`; actions `--bk-sp-3` below the text.
- **States:** a retry blocked by the provider shows a disabled "Retry in 23 s" with a live countdown.
- **Phone:** actions wrap to their own row under the text.
- **A11y:** errors use `role="alert"`; info and warning use `role="status"`; icons are decorative, the title states the problem.

### 7.37 Disclosure (and provenance disclosure)

`.bk-disclosure` (native `details`/`summary`), `.bk-provenance` (prototype `.as-evidence`)

- **Purpose:** hide detail that only some people need: help text, technical details, advanced fields.
- **Anatomy:** summary in 13px 500 `--bk-primary` with a 14px chevron that rotates 90° when open (150 ms); body `--bk-sp-3` below. Summary underlines on hover.
- **Provenance disclosure:** how an answer was produced ("How I got this"). A full-width toggle row (min 32px, hover `--bk-panel-alt`, `--bk-r-sm`): title 13px 500 `--bk-text` with a chevron, then a **summary line that is always visible** (12px muted: "Searched your transactions: 14 found, 1 to 28 Nov 2026"). **Collapsed by default.** Expanded: the step list (§7.46) with filters and a compact table (§7.47) per lookup. Provenance is never hidden; only the detail is.
- **States:** closed, open; nothing else.
- **Phone:** unchanged.
- **A11y:** native `details` where possible; a button toggle uses `aria-expanded` and `aria-controls`.

### 7.38 Log box

`.bk-log`

- **Purpose:** show a raw technical value exactly (error message, request path, cookie, URL) so it can be copied into a bug report.
- **Anatomy:** text in `--bk-font-mono` 12px/1.5 `--bk-text-secondary`, wrapping anywhere; 28px Copy icon button at the top right (shows a check for 2 s).
- **Sizes:** padding `--bk-sp-2` 40px `--bk-sp-2` `--bk-sp-3`, 1px `--bk-border`, `--bk-r-sm`, background `--bk-panel` (also inside a tinted callout).
- **A11y:** Copy button `aria-label="Copy technical details"`. The one place monospace is allowed besides code in chat and the cookie field.

### 7.39 Combobox

`.bk-combo`

- **Purpose:** a value that can be typed freely or picked from a fetched list (AI model name).
- **Anatomy:** text input (flex) + 38px secondary icon button (browse) that opens a picker popover: search field at the top (borderless input with search icon, divider below), list of options (13px, check in `--bk-primary` on the selected one, selected row `--bk-primary-subtle`), optional reload action, and a warning note at the bottom when the list could not be fetched ("Could not load models. Type the model name instead.").
- **Sizes:** gap `--bk-sp-2`; popover per §7.13; list rows 6px `--bk-sp-3`.
- **A11y:** input `role="combobox"` with `aria-expanded` and `aria-controls`; list `role="listbox"`, options `aria-selected`; typing filters the list; Escape closes.

### 7.40 Amount field

`.bk-amount-field` (prototype `.tx-money-input`, `.sbx-money-input`)

- **Purpose:** type a euro amount without fighting signs or formats.
- **Anatomy:** text input with a ` €` suffix inside at the right (muted, not editable); de-DE input and display with thousands separators ("18.000", "20,00"); tabular figures; no spinner buttons. Direction is never typed: where it matters a segmented control "Money out | Money in" sits beside the field.
- **Sizes:** input per §7.8 with right padding 32px (26px in 34px popover inputs); suffix 14px (13px in popovers) at 12px from the right.
- **States:** invalid input shows the form-field error (§7.21) ("Enter an amount like 20,00").
- **A11y:** `inputmode="decimal"`; the label includes the unit or the suffix is referenced with `aria-describedby`.

### 7.41 Rule row

`.bk-rule` (prototype `.sbx-rule`)

- **Purpose:** one what-if in the Sandbox: turn it on or off, see its effect, open its editor.
- **Anatomy:** switch (§7.10); a disclosure button with the name (14px 500, chevron) and a plain-language summary (12px secondary: "+250 € a month, from Feb 2027"); the impact at the right (Sora 600 14px, signed, whole euros, `--bk-positive` when it raises the year-10 balance, `--bk-negative` when it lowers it, `--bk-text-muted` when zero, with "in 10 years" in 11px muted below); a remove icon button.
- **Editor:** opens under the row, indented 48px to the name; two columns when the row is 400px or wider (gap `--bk-sp-4` `--bk-sp-6`), one column otherwise; fields are sliders (§7.11), amount fields (§7.40), segmented controls and selects. **Accordion: one editor open at a time**; opening one closes the other.
- **Sizes:** row padding `--bk-sp-4` 0, divided list (1px `--bk-border-subtle`) inside the one card; gap `--bk-sp-3`.
- **States:** off (name in `--bk-text-secondary`; impact in muted 500 with "if switched on"); expanded; removed (toast with Undo, §7.16). No type pills, no coloured borders, no nested panels.
- **Phone:** editor in one column without the indent under 300px row width.
- **A11y:** switch labelled "Include <name>"; disclosure `aria-expanded`/`aria-controls`; remove `aria-label="Remove <name>"`; adding a rule moves focus to its first control.

### 7.42 Sticky result bar

`.bk-resultbar` (prototype `.sbx-dock`)

- **Purpose:** keep the effect visible while the cause is edited, in one-column layouts where the result tile has scrolled out of view.
- **Anatomy:** label (12px secondary, "Scenario vs baseline in 10 years") over the value (Sora 600 14px, signed, tabular; projected balance after it in 12px muted); the whole bar is a button that scrolls to the hero.
- **Sizes:** padding `--bk-sp-3` `--bk-sp-4`, `--bk-floating`, 1px `--bk-border`, `--bk-r-md`, lg shadow; `position: sticky; bottom: 0` (directly above the phone tab bar), in flow at the end of the column so it never covers the last content.
- **States:** shown below 1280px only while the hero is out of view; hidden otherwise.
- **A11y:** a button labelled with its full text; value updates are not announced (the hero's region is the live one).

### 7.43 Full-height page layout

`.bk-shell--fullheight` (prototype `.as-shell`)

- **Purpose:** pages that work like an app pane (Assistant): fixed header, fixed bottom block, one scroll area between them, no page scroll.
- **Anatomy:** shell exactly `100dvh`; `main` is a flex column of header (fixed height, 72px desktop / 68px phone), scroll area (`flex: 1; min-height: 0; overflow-y: auto`, the **only** scroll container) and bottom block (composer and its messages). The scroll area spans the full main width so its scrollbar sits at the window edge; content inside uses the dashboard content box (max 1120px + 32px sides).
- **States:** short content sits at the bottom of the scroll area, next to the bottom block. Opening scrolls to the end; while the person has scrolled up (more than 100px from the end), new content does not pull them down.
- **Phone:** the shell becomes a column: main, then the bottom tab bar as a static last row. Nothing is fixed with guessed padding.
- **A11y:** the scroll area is focusable for keyboard scrolling and labelled.

### 7.44 Composer

`.bk-composer` (prototype `.as-composer-box`)

- **Purpose:** write a message to the Assistant.
- **Anatomy:** panel box (`--bk-panel`, 1px `--bk-border`, `--bk-r-md`, sm shadow in light) with an auto-growing textarea (14px/24px, 1 to 4 lines, then it scrolls) and a 36px action button (`--bk-r-sm`) at the bottom right. Footer under the box (12px muted): "AI answers can be wrong. Check important figures." and, from 1.800 characters, a counter at the right ("1.963 / 2.000", `--bk-negative` at the limit).
- **Action button:** **Send** (arrow-up 18px): primary fill when there is text; `--bk-panel-alt` with a muted icon when empty (never a violet button that does nothing). **Stop** (while answering): same 36px square, `--bk-panel-alt` with a 14px filled square icon in `--bk-text`, hover `--bk-border`; stops the answer and keeps what has arrived.
- **Sizes:** box padding 6px 6px 6px `--bk-sp-2`; footer `--bk-sp-2` below.
- **States:** focus ring on the box (2px `--bk-primary-fill`, offset −1px, border transparent); busy: textarea disabled with placeholder "Answering…", Stop shown; focus returns to the textarea when the answer completes or is stopped.
- **A11y:** Enter sends, Shift+Enter adds a line (stated in a visually hidden hint); Send `aria-label="Send"`, Stop `aria-label="Stop answering"`; max 2.000 characters.

### 7.45 Starter suggestions

`.bk-starters` (prototype `.as-starters`, `.sbx-starter`)

- **Purpose:** the first action on an empty page or panel: a short list of ready-made starts (Assistant questions, Sandbox what-if types).
- **Anatomy:** bordered buttons, each with a title (14px 500) and one line saying what it does or will show (12px muted: "Monthly chart with your average", "+200 € a month from now"). Sandbox items add a leading 16px type icon and a trailing `--bk-primary` plus; Assistant items have no icons.
- **Sizes:** padding `--bk-sp-3` `--bk-sp-4`, 1px `--bk-border`, `--bk-r-md` (Assistant) or `--bk-r-sm` (in a card), gap `--bk-sp-2`–`--bk-sp-3`. Assistant: 2-column grid, max 720px; Sandbox: one column.
- **States:** hover `--bk-panel-alt` and border `--bk-text-muted`.
- **Phone:** one column.
- **A11y:** real buttons; activating one acts at once (sends the question, adds the rule and focuses its editor).

### 7.46 Step list

`.bk-steps` (prototype `.as-steps`)

- **Purpose:** show the work behind a result, live while it runs and afterwards as evidence (Assistant lookups).
- **Anatomy:** one row per step: 16px status icon (check in `--bk-positive`, alert in `--bk-negative`, loading ring in `--bk-primary` while running), label (13px secondary; `--bk-text` while running), detail line (12px muted: "10 largest of 63 expenses, 1 Oct to 31 Oct 2026"), elapsed seconds right-aligned while running ("6 s", 12px muted tabular). Applied filters follow as one comma-separated line ("Filters: Groceries, 1 Nov 2026 to 30 Nov 2026, expenses only").
- **Sizes:** gap `--bk-sp-2` between rows and between icon and text.
- **States:** before any step: one "Thinking…" row with the ring, elapsed shown from 3 s; done; error ("No matching transactions found for this search." as the detail when a lookup is empty).
- **A11y:** a list; icons carry text equivalents ("done", "failed"); the running row is inside an `aria-busy` region.
- Not to be confused with a numbered how-to list inside a disclosure, which is a plain `ol` (`.bk-ol`, muted tabular markers).

### 7.47 Compact in-card table

`.bk-table--compact` (prototype `.as-table`, `.bk-ins-table`)

- **Purpose:** a short table inside a card or an answer (recurring payments, chart data, evidence rows), without the full data-table chrome.
- **Anatomy:** 13px; header 12px 500 secondary with a 1px `--bk-border` rule; rows divided by `--bk-border-subtle`; amounts right-aligned 500 tabular, **signed**, income in `--bk-positive`; first and last cells flush with the content edge (no edge bleed); optional footer row (Average) in 500. No row hover, no box border (no panel in a panel).
- **Sizes:** cells 10px `--bk-sp-3`.
- **States:** all rows shown (no inner scroll, no cap) except evidence tables, which show 5 rows and a primary text button "Show all 10 rows"; a truncated lookup adds an info note ("Showing 50 of 213 matching transactions. Ask me to narrow the search for the full picture.").
- **Narrow container** (under 480px, or 500px for Insights): secondary columns fold into a muted second line of the first cell ("17 Oct 2026, Transport", "Groceries, every 31 days, seen 10 times"), switched by container width, not viewport.
- **A11y:** real `table` with `th scope`; a caption or `aria-label` when the table has no visible title.

### 7.48 Insight card

`.bk-ins`

- **Purpose:** answer one question about the person's money (Insights, §9.2).
- **Anatomy, in this order:** (1) the question as the title (subhead, plain words: "How long would your money last without income?") with the basis as meta at the right (12px muted); (2) the number (stat 28px, unit in `.bk-frac`) with a short unit label (13px 500 secondary: "a month", "by Nov 2036") and optionally a status badge; (3) one sentence (13px secondary, max 68ch) that answers the question and names the cause, key figures in `--bk-text` 500; (4) the graphic, drawn at its measured size, legend above for 2+ series; (5) facts (§7.20): the inputs behind the number.
- **Sizes:** head `--bk-sp-3` below; sentence `--bk-sp-1` above and `--bk-sp-4` below; facts `--bk-sp-3` above with a hairline above the first row; charts min 200px.
- **States:** insufficient history (panel-level empty with the title kept, centred in the row height), loading (skeletons in this anatomy: title bar, 28px value bar, sentence bar, chart block).
- **Phone:** the basis moves under the title.
- **A11y:** the card is a `section` labelled by its question; prose uses non-breaking spaces before `%`, `€` and `pp`.

### 7.49 Zone meter

`.bk-zone-meter` (replaces gauges and rings)

- **Purpose:** place one value on a scale with named zones (safety net: months of cover).
- **Anatomy:** an 8px track split into zones (each `--bk-panel-alt`, 2px gaps), zone names above (11px chart ink; the zone the value is in in `--bk-text` 500), ticks with values below (11px, "0", "3", "6", "12 months"), a fill from zero to the value in the status colour. Above the scale end the fill is full. **The value is not printed on the meter**; the card's number states it.
- **Sizes:** 56px total height, full card width, 4px track radius.
- **States:** status colours follow the badge beside the number (negative, warning, positive).
- **A11y:** `role="meter"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` ("8 months, excellent coverage").

### 7.50 Deviation-from-average chart

`.bk-chart-deviation`

- **Purpose:** show how far each month is from the average (spending volatility), not the totals (the dashboard's average card shows totals).
- **Anatomy:** one column per complete month, from the average line (not from zero) up or down to the month's value; the average as a dashed 1.5px `--bk-text` line labelled "avg" in a reserved 28px right gutter and with its value on the y-axis; a band of ±1 standard deviation in `--bk-spend` at 14 % ("Typical range"). Columns: inside the band `--bk-spend-soft`, outside `--bk-spend`. Symmetric y-axis with signed labels ("+250 €", "−250 €").
- **Sizes:** columns per §8.3; chart fills its card (min 200px).
- **A11y:** `role="img"`, label lists each month's signed difference; legend: Typical range, Month.

### 7.51 Broken outlier column

`.bk-chart-break`

- **Purpose:** keep small columns readable when one value is far larger (one rent day in 30 days of spending).
- **Anatomy:** the y-scale fits the second-highest value; a column above it is drawn to the top of the plot with a break mark (two 3px gaps in `--bk-panel`, slanted) and its true value above it (11px 500, "1.468 €").
- **Rule:** only one column may be broken; if two values exceed the scale, the scale fits the larger and nothing breaks.
- **A11y:** the true value is in the tooltip and the `aria-label`; never only in the break label.

### 7.52 Income lane

`.bk-chart-lane`

- **Purpose:** show income days on a spending chart without a second axis.
- **Anatomy:** a 16px lane above the plot, separated by a 1px `--bk-chart-grid` line; a 6px `--bk-income` dot on each day with income; the amount beside the dot (11px 500 `--bk-positive`, tabular) when it fits: largest first, right of the dot, else left, never overlapping. Amounts that do not fit appear in the facts and the tooltip.
- **A11y:** included in the chart's `aria-label` ("Income on 1 Nov: 4.164,25 €").

### 7.53 You-vs-guideline bar

`.bk-bar-guide`

- **Purpose:** compare a split with a rule of thumb (50/30/20) on one grid.
- **Anatomy:** two rows with labels at the left (12px 500 secondary): "You", a 16px stacked bar (needs `--bk-spend`, wants `--bk-spend-soft`, saved `--bk-net`, 2px gaps, 4px radius); "Guideline", an 8px bar of `--bk-chart-axis` segments at 50/30/20, labelled below in 11px ("Needs 50 %"; under 420px card width only "50 %"). Both bars share one width, so segment edges compare directly.
- **States:** deficit (spending above income): saved is 0 and the bar shows the split of spending.
- **A11y:** `role="img"`, label states both splits.

### 7.54 Run strip

`.bk-runstrip`

- **Purpose:** the outcome of each recent run at a glance (sync history).
- **Anatomy:** one mark per run, oldest left, in a 24px strip with 3px gaps; succeeded = full height `--bk-income-soft`, partial = half height `--bk-warning`, failed = 6px stub `--bk-negative`. **Height differs by status**, so colour is never the only signal. First and last date below (11px chart ink).
- **Sizes:** marks flex equally, min 2px wide, 2px top radius.
- **A11y:** `role="img"` with an `aria-label` that states the counts and the failure dates.

### 7.55 Event hairline on time charts

`.bk-chart-event`

- **Purpose:** mark a one-time event on a time chart (a one-time what-if, "New car −18.000 €").
- **Anatomy:** a 1px `--bk-chart-axis` vertical line across the plot at the event's month; label above the plot (11px 500 chart ink, signed amount). Labels keep 14px apart; colliding labels stack upward.
- **A11y:** the event is listed in the chart's `aria-label` and the tooltip of that month.

### 7.56 Comparison bars on one scale

`.bk-compare`

- **Purpose:** compare a few values of one quantity (months of cover today, at baseline, with the scenario).
- **Anatomy:** one row per value: label (13px secondary, 112px column; 88px on phone), a meter track (§7.25) on a scale **shared by all rows** (max = largest value, rounded up), value at the right (13px 500 tabular, 96px column; 84px on phone). Fills: reference values `--bk-text-muted` or `--bk-spend`, the value in focus `--bk-primary-fill`.
- **Sizes:** rows gap `--bk-sp-3`; columns gap `--bk-sp-3` (`--bk-sp-2` on phone).
- **A11y:** each row is a `role="meter"` with its label and value text.

### 7.57 Date range picker and calendar

`.bk-period-pop`, `.bk-cal-*` (`src/components/shared/date-range-picker.tsx`, `src/components/ui/calendar.tsx`)

- **Purpose:** the one way to pick a period: the Dashboard period heading (`trigger="navigator"`, commits at once) and the Transactions Period filter (`trigger="filter"`, Apply/Cancel). Native date inputs are not used.
- **Navigator trigger:** the button's text is always the active period's name; `triggerLabel` applies to the filter trigger only and is ignored here. The button carries no `aria-label` — its visible text is its name, and `aria-haspopup="dialog"` plus `aria-expanded` state the behaviour. With `headingId` set, the button is wrapped in an `<h2>` carrying that id, inside the popover root and around the trigger, so the heading's accessible name is the period and the popover still anchors to the button.
- **Anatomy:** popover (§7.13) with a Quick select column (presets, 13px) and a Custom range calendar of two months (one month below 1040px viewport width and on phone). Apply mode adds a footer with Cancel (ghost) and Apply.
- **Calendar:** day cell 32×32 (36px on phone), `--bk-r-sm`. Selected single day: `--bk-primary-fill`, radius 8. A range is one continuous band: start 8px left and 0 right, middle 0 (fill token at 16%), end 0 left and 8px right; no pills or circles. Today: 1px `--bk-primary` inset outline, no fill. Outside days are hidden so each day shows once. Weeks start Monday. First click sets the start, second sets the end; a third click starts over.
- **A11y:** day and nav buttons are real buttons with the global focus ring and pointer cursor; in apply mode the presets are a `radiogroup`.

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

| Mark            | Spec                                                      |
| --------------- | --------------------------------------------------------- |
| Bar / column    | max 24px thick. 3px rounded data-end, square at baseline. |
| Line            | 2px stroke, round join/cap                                |
| End-dot         | 6-8px diameter, filled with series colour                 |
| Area fill       | Series hue at 12% opacity                                 |
| Gridlines       | 1px solid `--bk-chart-grid`                               |
| Axis / baseline | 1px `--bk-chart-axis`                                     |

### 8.4 Tooltip

```js
{
  backgroundColor: '--bk-floating',
  borderColor: '--bk-border',
  borderWidth: 1,
  borderRadius: 8,
  textStyle: { fontFamily: 'DM Sans', fontSize: 12, color: '--bk-text' },
  padding: [8, 12],
}
```

Hand-drawn charts (SVG and HTML) show their values in the shared chart tooltip (`useChartTooltip`, `src/components/charts/chart-tooltip.tsx`), styled like the ECharts one. Never use a native title (`<title>` or `title=`). A column or day triggers over its whole slot; a tap opens the tooltip.

The column hover band of ECharts charts comes from `shadowPointer()` in `chart-theme.ts`: it sits behind the marks, never over them.

### 8.5 Legend

- Always present for 2+ series. Single series: no legend.
- Position: below the card head, above the chart.
- Items: coloured dot (8px circle) + label in `--bk-chart-ink` 11px.

### 8.6 Specific charts

**Balance history** (line chart):

- 3 lines: total (violet 2.5px), account-1 (green 1.5px), account-2 (sky 1.5px).
- One point per bucket of the selected period (§9.1: day, ISO week or month by the period's length): the balance at the END of the bucket (end of day for day buckets; the current balance for the bucket that ends today). The meta names the exact range ("2 accounts, 1–5 Dec 2026"). Labels as for Income vs expenses; with narrow slots they thin out (counted back from the last bucket, which always keeps its label); a span over several years adds the year. The tooltip heading names the date measured ("5 Dec 2026", "End of week, 6 Dec 2026").
- **Y-axis domain:** step = nice step for (max − min) / 4 (1, 2, 2,5 or 5 × 10ⁿ). Min = largest step multiple at or below (min − 5 % of range); max = smallest step multiple at or above the max. Zero is included only when the lowest balance is within one step of zero or negative. (Demo: 5k to 25k, not 0 to 30k.)
- **No area fill** when the axis does not start at zero (an area implies a zero baseline).
- End dots on each line. Direct end labels (name + rounded value, `Total 24.198 €`) to the right of the plot, 118px reserved.
- **Label collision:** end labels keep at least 14px between baselines; overlapping labels are pushed apart around their mean, and a 1px `--bk-chart-axis` leader joins a label moved more than 3px from its dot.
- When the plot would be narrower than 240px with labels reserved (phone, narrow cards), end labels are dropped and a legend with values (`Total 24.198 €`) sits under the card head instead.

**Income vs expenses** (grouped bars):

- Paired bars per bucket: income (`--bk-income`) + expenses (`--bk-spend`). The buckets are those of the selected period (§9.1: one per day, ISO week or month). Max 20px wide (30 % of the slot, min 8px; min 3px when the slot is under 28px), gap 4px (2px under a 16px slot, 1px under 8px). The pair never takes more than 85 % of its slot, so dense charts (62 days) get thin bars (floor 1,5px) rather than overlapping ones. Rounded data end (radius at most half the bar width), square baseline. A partial bucket (the period cuts the first or last week or month short) or an unfinished one (it holds today) uses `--bk-income-soft` / `--bk-spend-soft` with a 1px outline in the full colour. Axis labels: day "5" (with the month on the first bucket and on the 1st: "1 Dec"), week "30 Nov" (its first day), month "Dec". When a slot is narrower than its label (36px for day and week, 30px for month) the labels thin out, counted back from the last bucket, which always keeps its label; a span over several years adds the year under the first label and wherever the year changes. Net dots shrink with the slot (8px, 5px under 14px, 3px under 8px).
- Y-axis from 0 (bars need a zero baseline); goes below 0 only if a net value is negative.
- Net: solid 2px line + 8px dots connecting centres of bar groups, in `--bk-net`.
- Legend: 3 items (income, expenses, net). The card subtitle names the exact range and the bucket size ("1–5 Dec 2026, per day. Click a bar to view transactions").
- Tooltip heading names the exact bucket span: "5 Dec 2026", "1–7 Dec 2026", "Nov 2026"; a partial bucket adds "(part of week)" or "(part of month)", the one holding today with nothing cut off adds "(so far)".
- Clicking a bar navigates to the transactions of exactly that bucket's days (`/transactions?dateFrom=<from>&dateTo=<to>`, clipped to the period).

**Money flow** (Sankey):

- ECharts Sankey series. Income node left, category nodes + "Saved" node right.
- No entrance animation: ribbons are drawn at once and redrawn without motion when the period, account or theme changes.
- Link opacity: from 35% to 85% (dark), from 40% to 85% (light; 20 to 70 % read as an empty wash on the light ground).
- Category nodes use category colours. "Saved" uses `--bk-primary`. Nodes come from the shared grouping rule (§8.6a), so every amount equals the legend amount (Other 300,29 € in both).
- Drawn at the card's measured size (fills the card height in its row); text stays 11px at every width, never scaled with the SVG.
- The card spans the full row (12/12) and is the only category graphic on the dashboard: every group of §8.6a is labelled with its amount, so there is no separate donut or category card.
- Labels: left "Income" in Sora 600 13px + amount 11px. Right: name (left) + amount (right-aligned) in DM Sans 11px in a label column that is 26 % of the card width, 190 to 220px; long names are shortened with an ellipsis so they never reach the amount. Baselines go through the shared collision helper (`resolveCollisions`, 15px gap), so crowded small nodes push labels down or up and never overlap; the chart height grows with the number of groups. "Saved" label: amount + "25,7 % of income" under it. Under the chart, a muted 11px line lists what Other includes.
- **Phone / cards narrower than 520px:** the Sankey is replaced by one stacked bar (16px, full width): "Income 4.263,89 €" above, segments in group order and category colours, then "Spent 3.167,05 € (74,3 %)" left and "Saved 1.096,84 € (25,7 %)" right, then the category list (dot, name, amount, integer percentage; Other carries its "Includes ..." line) so every amount is readable.

**Monthly average bars:** see §7.6a (zero baseline, month labels, labelled average line, bars across the full card width minus the 30px label gutter).

**Stat sparklines:**

- 64px slot, full width. Area fill at 12% opacity + 1.5px line + 3px end dot. 6 data points (Jun-Nov).
- Domain min..max with 10 % padding (no axis, so no baseline is implied). No labels.

**Savings-rate columns** (replaces the ring, which repeated the figure):

- 6 columns filling the 64px slot, 6px gaps, zero baseline, top = max rounded up to 10 %.
- Previous months `--bk-net-soft`, current month `--bk-net`. A rate of 0 or below shows a 2px stub (negative in `--bk-negative`).

**Expense-to-income ratio bar:**

- Track: 8px height, 4px radius, `--bk-panel-alt`, full slot width, bottom-aligned with axis labels "0 %" and "100 % of income" (11px).
- Fill: `--bk-spend` to the current ratio. Above 100 % (spending exceeds income) the fill turns `--bk-negative`: that is the worse state.
- Marker: 2px `--bk-text` line at the average over complete months (§5.5), 6px beyond the track, labelled "6-month avg 73,9 %" (11px, 500) above it; the count follows the months used ("5-month avg").

#### 8.6a Shared category grouping (Sankey, category list, phone stacked bar)

One function produces the groups for every category graphic on a page:

1. Start from the period's spending by category.
2. Every category below **2 % of the period's total spending** folds into **Other** (together with the real "Other" category).
3. If more than 10 groups remain, fold the smallest into Other until 10 remain.
4. Sort by amount descending; **Other is always last**.
5. Percentages are of total spending, rounded to integers in the legend.
   The Other group keeps the list of what it includes for the legend note. No chart may group differently.

**Dashed projection line** (Insights only):

- `stroke-dasharray: 6 4`, same colour and weight as a solid line. Always accompanied by a confidence range band (semi-transparent polygon). Built from complete months only (§5.5).

**Page-specific charts** are specified as components: deviation from average (§7.50), broken outlier column (§7.51), income lane (§7.52), you-vs-guideline bar (§7.53), run strip (§7.54), event hairline (§7.55), comparison bars on one scale (§7.56), zone meter (§7.49), category composition bar (§7.31).

### 8.7 Edge cases

| Case                                                | Behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spending > income (net is negative)                 | "Saved" band in Sankey disappears. Net value and sparkline show negative in `--bk-text` with `−`. Savings rate shows its (negative) value; its column is a `--bk-negative` stub. Expense-to-income fill turns `--bk-negative` (worse state).                                                                                                                                                                                                                                                                            |
| Previous period tiny, zero, sign-flipped or missing | Change indicator follows §5.4: absolute € change when the previous value is under 100 €, the sign flipped or the % is beyond ±999 %; pp for rates; no indicator without previous data. Never print "+3.494,0 %".                                                                                                                                                                                                                                                                                                        |
| Previous period value very close to current         | `±0,0 %` muted, no arrow, no colour.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Small categories                                    | Shared grouping rule §8.6a: below 2 % of spending folds into Other in every category graphic, listed in the legend note.                                                                                                                                                                                                                                                                                                                                                                                                |
| Balance lines far from zero                         | Non-zero y-min per §8.6 balance rules; no area fill.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Colliding end labels / Sankey labels                | Collision pass (min 14px between baselines) with leader lines; legend fallback when the plot is under 240px.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Narrow container                                    | Charts redraw at their measured width; text never drops below 11px. Sankey → stacked bar below 520px card width.                                                                                                                                                                                                                                                                                                                                                                                                        |
| No income in a period                               | Expense-to-income shows "---". Savings rate shows "---". Sankey shows only the expense side.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Multi-month selection                               | Stats show totals for the range. Averages follow the selected period when it spans two or more calendar months; when the selection is a single month or shorter, averages are computed over up to six complete months ending with that month. In both cases only complete months are averaged (§5.5). The heading always states the months averaged in plain text beside the title (for example "Jun to Oct 2026 average, Nov so far"). The mini bar charts show the months of that span, capped at the most recent 12. |
| Incomplete months (complete-months rule)            | Averages, baselines, projections, deviations and coverage figures (safety net, months of cover) use complete months only. A partial first month and the incomplete current month are excluded; the current month may show as its own column or total. The span text states the months used. Applies to the dashboard averages and ratio marker, every Insights card except "last 30 days", and the Sandbox baseline.                                                                                                    |
| Fewer than 3 complete months                        | Projections, volatility and the Sandbox switch to their "not enough history" states, which say how many complete months exist and when the figure will appear.                                                                                                                                                                                                                                                                                                                                                          |
| Stat sparklines                                     | Always show the six months ending with the selected period's last month. The tile's figure and change indicator are for the selected period itself.                                                                                                                                                                                                                                                                                                                                                                     |
| More categories than 10                             | Covered by §8.6a step 3.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Single account                                      | Account filter shows only that account. Balance history shows one line. No legend needed.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| No data at all                                      | Page-level empty state. No stack of empty panels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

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
- Donut or pie chart anywhere (the dashboard has none; category amounts are in the Money flow).
- Gauges, dials and rings for a single figure (§2 item 8); use the zone meter (§7.49).
- A smoothed line through daily or sparse data (it invents values between days); use columns.
- Letting one outlier flatten every other column; use the broken outlier column (§7.51).
- A column chart of monthly totals where the question is about deviation; use the deviation chart (§7.50).
- Two comparable quantities drawn on two different scales; use comparison bars on one scale (§7.56).

---

## 9. Page templates

### 9.1 Dashboard

**Scope split.** The page says plainly which parts follow the period picker.

- **Header:** title and the Account filter. The account filter applies to everything below.
- **Today block (does not follow the period):** the total balance hero ("Total balance today"; with one account selected the label reads "<Account> balance today" and every figure is that account's, the "vs <date>" and "since <date>" lines name their own dates and are measured from today) and the Accounts tile.
- **Period section (everything below follows the period):** the section heading **is** the period control (§7.2): the period's name as a button that opens the picker, then prev/next, then the exact days as muted meta — printed once, and only when the name does not already give them ("December 2026 · 1–5 Dec"; "November 2026" alone; "6 Sep – 6 Oct 2026" alone; "Last 6 months · 6 Jun – 5 Dec 2026"). Under it: the five stat tiles, Monthly averages, Money flow, Balance history and Income vs expenses. Balance history and Income vs expenses show **exactly the selected period** (from its first day to its last day, the end clamped to today), split into buckets by the period's length: up to 62 days one bucket per **day** (every day, zero days included); 63 to 186 days one bucket per **ISO week** (Monday start); longer one bucket per calendar **month**. The first and last week or month are clipped to the period and kept, marked partial (soft series colours with an outline); the bucket that holds today is marked unfinished the same way. There is no fallback to a six-month window and no leading bucket is dropped: "This month" on 5 Dec shows 1–5 Dec, five day bars; "Last 6 months" shows weeks; "Last 12 months" shows months with a partial first and last month. Income and expenses count only bookings inside the period and inside the bucket, so the bars add up to the stat tiles. Balance history gives the balance at the end of each bucket. "All time" starts at the first booking, and a period that starts before the first booking is moved up to it (nothing to show before). Their subtitle or meta names the exact range ("1–5 Dec 2026").
- Card subtitles do not repeat the period; the heading carries it.
- **Monthly averages follow the period.** They use the complete months inside the selected period (§5.5), and only when two or more fit entirely inside it. A shorter selection (a week, one month, "last 30 days") has too few complete months, so the latest complete months up to the period's end are used instead. The heading meta always names the months: "Jun to Oct 2026 average" (months inside the period) or "Last 5 complete months: Jun to Oct 2026" (fallback). The incomplete current month never enters an average; it may appear as its own column ("Nov so far").
- Empty period: the hero and Accounts stay, the period heading with its navigator stays, and the empty state sits under the heading.

Desktop (viewport 1280px and wider; content max 1120px, centred):

```
+----------+----------------------------------------------------------+
| sidebar  |  Dashboard                              [All accounts v] |
|          +--------------------------------------+-------------------+
|          | Total balance today  spark Jul..Dec  | Accounts          |
|          | 24.198,06 €                          | Girokonto 11.698  |
|          | +1.096,84 € (+4,7 %) vs 31 Oct 2026  | Tagesgeld 12.500  |
|          | +4.718,56 € since 30 Jun 2026        |                   |
|          +--------------------------------------+-------------------+
|          | November 2026 v   < >                                    |
|          | Income  | Expenses | Net     | Savings  | Exp/Inc        |
|          | +4.263  | -3.167   | +1.096  | 25,7 %   | 74,3 %         |
|          | +3,0 %  | -22,4 %  | +1.036 €| +24,2 pp | -24,2 pp       |
|          | [spark] | [spark]  | [spark] | [cols]   | [ratio bar]    |  <- 64px slots
|          | Monthly averages  Jun to Oct 2026 average                |
|          | Avg income 4.149 | Avg spend 3.066 | Avg net 1.083      |
|          | [bars+months+avg]| [bars+months]   | [bars+months]      |
|          +----------------------------------------------------------+
|          | Money flow (12/12)                                       |
|          | Sankey, every category with its amount, Other last,      |
|          | "Other includes ..." line                                |
|          +---------------------------+------------------------------+
|          | Balance history (7/12)    | Income vs expenses (5/12)    |
|          +---------------------------+------------------------------+
|          |       57 transactions from 1 Nov 2026 to 28 Nov 2026     |
+----------+----------------------------------------------------------+
```

Every row's cards end at the same height (§7.3).

Tablet (641-1279px): sidebar stays. Hero and Accounts each full width (accounts in 2 columns). Stat row 3+2. Averages stay 3 across. Money flow full width. Balance history 7/12 + Income vs expenses 5/12.

### 9.1a Dashboard on phone (640px and below)

```
+------------------------------+
| Dashboard                    |
| [All accounts v]             |
| +--------------------------+ |
| | Total balance today      | |
| | 24.198,06 €              | |
| | +1.096,84 € (+4,7 %) ... | |
| | [sparkline, full width]  | |
| +--------------------------+ |
| | Accounts (stacked)       | |
| +--------------------------+ |
| December 2026 v              < >  |
| 1–5 Dec                          |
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
| |  + category list         | |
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
- All charts full width at their real size with 11px text. Sankey replaced by the stacked bar with the category list (§8.6). Balance history uses the value legend instead of end labels.
- Nothing is dropped: every figure from the desktop page is present.

### 9.2 Insights

Insights answers questions the dashboard does not. It never repeats the dashboard's figures (balance hero, income, expenses, net, savings rate, expense-to-income, monthly averages, category split, balance history). An input taken from those figures, such as the total balance in the safety-net sum, appears only as a fact row under the answer.

Reference: `prototype/insights.html`, `prototype/pages/insights.css` (`?state=insufficient` for the not-enough-history states).

**Header.** Title "Insights". No filters: insights cover all accounts. At the right, the period basis once, as plain 12px muted text: "Jun to Oct 2026, complete months". No footer: the months left out are not listed.

**Text budget (every card).** Title is the question. One headline figure. At most one verdict line under it, about 12 words or fewer ("You save 28 %, above the 20 % target."), with no second sentence and no guideline lecture. The graphic stays, with the shortest labels. At most one muted caveat line, only when the data is thin (projection with fewer than 6 complete months or volatile cash flow). The basis is not repeated per card unless it differs from the page (last 30 days). Extra detail goes in a tooltip or is dropped. Not-enough-data states are one sentence ("Needs 3 complete months, you have 1.").

**Data window** (every card, §5.5):

- Complete months only, up to six: Jun to Oct 2026 in the demo. The incomplete current month and a partial first month are never averaged in.
- The one exception is "What did the last 30 days look like?", a rolling window of the last 30 calendar days that states its dates in the card meta (30 Oct to 28 Nov).
- A card states its basis in the meta when it differs from the page basis.
- Projections and milestones are whole euros with `~`; measured amounts keep cents.

Every card uses the insight card anatomy (§7.48): question, number, sentence, graphic, facts.

Desktop (1280px and wider; content max 1120px):

```
+----------------------------------------------------------------+
| Insights                       Based on Jun to Oct 2026, all ... |
+----------------------------------------------------------------+
| Where is your balance heading?          A rough estimate, not...|
| ~160.987 € by Nov 2036   |  legend                              |
| sentence                 |  dashed projection + likely range    |
| 1 / 3 / 5-year facts     |  0..175k, Today..2036                |
| caveat                   |                                      |
+----------------------------------------------------------------+
| How does your income split against the 50/30/20 rule?          |
| Needs 55 %     | Wants 18 %     | Saved 27 %                     |
| You       [=========needs========|==wants==|====saved====]      |
| Guideline [--------50-----------|----30----|----20----]         |
| sentence                                                       |
+---------------------------+------------------------------------+
| How long would your money | What goes out every month?         |
| last? 8,0 months [badge]  | 1.582,48 € a month                 |
| zone meter 0-12 months    | composition bar + legend           |
| facts                     | compact table, all rows            |
+---------------------------+ (spans two rows)                   |
| How steady is your        |                                    |
| spending? ±262,81 €       |                                    |
| deviation chart + band    | recurring income note              |
+------------------+--------+------------------------------------+
| Do you spend     | What did the last 30 days look like?        |
| more at weekends?| 44 € on a typical day                       |
| Mon..Sun columns | 30 daily columns, broken outlier, income    |
| facts            | lane, facts                                 |
+------------------+---------------------------------------------+
```

**Layout.**

- Projection 12 columns, budget split 12.
- One grid for the rest (`grid-template-rows: auto 1fr auto`): safety net cols 1–5 row 1, recurring cols 6–12 rows 1–2, volatility cols 1–5 row 2, weekdays cols 1–4 row 3, last 30 days cols 5–12 row 3. Safety hugs its content; volatility's chart takes the remaining height so its bottom meets recurring's (§7.3).
- Tablet (641–1279px): projection, budget and safety full width; volatility 6 + weekdays 6 (both fill charts, equal bottoms); recurring full width; last 30 days full width.
- Phone (640px and below): one column in source order (projection, budget, safety, recurring, volatility, weekdays, last 30 days). 16px gutter, 12px gaps, 16px card padding, bottom tab bar with Insights active. Nothing is dropped.

**1. Where is your balance heading?** (balance projection)

- Number: projected balance at the 10-year point in `--bk-net`, `~`, whole euros; label "by Nov 2036". Card meta always: "A rough estimate, not a guarantee".
- Sentence: the monthly saving it assumes, its basis, and the likely range: "If you keep saving +1.139,90 € a month, your average from Jun to Oct 2026, you would likely have between 158.215 € and 163.759 € in ten years."
- Facts: 1, 3 and 5-year milestones (month and year, "~37.877 €").
- Caveat (12px muted) by confidence: fewer than 6 complete months: "Based on 5 complete months, so treat it as a rough guide. It sharpens as your history grows."; volatile cash flow: "Your monthly cash flow varies a lot, so treat this as a rough guide."; otherwise none.
- Chart: dashed projection line (`--bk-net`, 2px, `6 4`) with the likely range band (`--bk-net` at 14 %), §8.6. Hollow dot at Today, filled end dot, no end label (the number states it). Y-axis from 0 when the current balance is within one step of zero (§8.6 balance rule), compact labels ("25k"). X labels "Today", 2027 … 2036, every k-th year so labels stay 44px apart, the last year always shown. Hover per year: "Nov 2027: about 37.877 € (likely 37.000 € to 38.753 €)".
- Card 680px or wider: summary column 272px left, chart right (gap `--bk-sp-8`). Narrower: summary above the chart.
- Fewer than 3 complete months: panel-level empty "Not enough history yet. The projection needs 3 complete months of income and spending. You have 1 so far, so it appears in early February 2027."

**2. How does your income split against the 50/30/20 rule?** (budget split)

- Numbers: Needs, Wants, Saved as integer % of income over the complete months; amount below (12px muted); difference to the guideline in pp ("+5 pp vs 50 % guideline", "+7 pp vs 20 % target"). Saved in `--bk-net`; needs and wants in `--bk-text`. Values step to 24px under 420px card width.
- Graphic: you-vs-guideline bar (§7.53).
- Sentence: the single most relevant coaching line: saving first when the target is met, otherwise the largest gap. No red: being over a guideline is not a change for the worse.
- Deficit (spending above income): Saved shows "0 %" in `--bk-negative` (worse state, §3.7), the split is of spending, and the sentence states the deficit in euros ("You spent 312,40 € more than you earned"). No banner.

**3. How long would your money last without income?** (safety net)

- Number: months of cover, one decimal, "8,0 months". Status badge: under 3 "Building up" (negative), 3 to 6 "Good coverage" (warning), 6 and more "Excellent coverage" (positive).
- Sentence: "Your balance would cover 8 months of your usual spending. Six months or more counts as excellent."
- Graphic: zone meter 0 to 12 months (§7.49), zones "Building up", "Good", "Excellent", ticks 0 / 3 / 6 / 12 months. No ring, no gauge.
- Facts: total balance today; average monthly spending with its span ("Jun to Oct 2026").

**4. What goes out every month?** (regular payments)

- Detection merges by counterparty: one row per payee (§13).
- Number: sum of the detected monthly expense groups, "1.582,48 € a month".
- Sentence: count, share of average monthly income (complete months), and the largest item's share: "11 regular payments take 38 % of your average monthly income of 4.149,39 €. Rent is 60 % of them."
- Category composition bar (§7.31), static legend with rounded amounts and the Other note ("Other includes Healthcare 29,99 €, Entertainment 23,98 €.").
- Compact table (§7.47), largest first, all rows: Payment (payee 500; category marker and name below), Every ("31 days"), Seen ("6 times"), Average (right, tabular, signed `−`). Below 500px card width Every and Seen fold into the second line: "Groceries, every 31 days, seen 10 times".
- Income groups never appear in the table; they get one note line under it (12px muted, amount in `--bk-positive`): "Also regular: income from TechCorp GmbH, +4.086,00 € every 31 days, seen 6 times."
- None found: panel-level empty "No regular payments found yet. A payment counts as regular once it shows up 3 times, about a month apart, with a similar amount."

**5. How steady is your spending?** (volatility)

- Number: standard deviation of monthly spending over the complete months, "±262,81 €" with label "typical swing".
- Sentence: the average, the variation as a percentage ("a variation of 8,7 %"), and the months outside the typical range with their signed difference.
- Chart: deviation from average (§7.50), one column per complete month.
- Fewer than 3 complete months: panel-level empty "Needs 3 complete months. You have 1 so far."

**6. Do you spend more at weekends?** (weekday profile)

- Number: weekend versus weekday difference per day with spending, signed %, "+7,3 % per weekend day", in `--bk-text` (not a change over time, so no semantic colour).
- Sentence: both daily averages and the cause when regular payments distort them: "A weekend day with spending costs 132,07 €, a weekday 123,07 €. That is mostly rent and bills falling on a weekend twice; without them it is even."
- Chart: Mon to Sun columns (average per day with spending, complete months), weekdays `--bk-spend-soft`, Sat and Sun `--bk-spend` with labels in `--bk-text` 500; legend Weekday / Weekend; zero baseline; tooltip "Sat: 127,79 € per day with spending (20 days)".
- Facts: weekday total and days with spending, weekend total and days, the averages without regular payments.

**7. What did the last 30 days look like?** (daily pulse)

- Number: median daily spending over the last 30 calendar days, "44 € on a typical day". Meta: "30 Oct to 28 Nov 2026".
- Sentence: days without spending and what the biggest day was.
- Chart: 30 daily columns (`--bk-spend-soft`, max 24px, 2px rounded end) with the broken outlier column (`--bk-spend`) (§7.51) and the income lane (§7.52). X labels weekly ("1 Nov", "8 Nov" …), the last day only when 64px or more from the previous label. Days without spending stay empty. No smoothed line.
- Facts: biggest day (amount, date, what went out); each income (amount in `--bk-positive`, date, payer).

**States.**

- No transactions at all: page-level empty state (§7.22), never seven empty cards.
- Not enough history: projection, regular payments and volatility switch to their panel-level empty with the title kept. Weekdays, last 30 days, safety net and budget split render from the first complete month (last 30 days from the first day).
- Loading: skeletons in the insight card anatomy.
- Error: a negative tinted callout (§7.36) in place of the grid, with "Try again".

### 9.3 Transactions

Reference: `prototype/transactions.html`, `prototype/pages/transactions.css` (`?state=filtered`, `?state=empty`, combinable with `?theme=light`).

Desktop (1280px and wider; content max 1120px):

```
+----------+----------------------------------------------------------+
| sidebar  |  Transactions                                            |
|          +----------------------------------------------------------+
|          | [Search description or counterparty ] [Categories 2 v]   |
|          |                       [Accounts v] [Period v] [Amount v] |
|          | Filtered by [■ Groceries x] [■ Dining x] [This month x]  |
|          |             [At least 20 € x]  Clear all                 |  <- only while filters apply
|          +----------------------------------------------------------+
|          | Summary                              1 Nov to 28 Nov 2026|
|          | Income     | Expenses    | Net cash flow | Largest expense|
|          | +24.896,31 | −18.398,25  | +6.498,06     | −950,00        |
|          | 13 bookings| 285 bookings| 26,1 % of inc.| Hausverw., 1 Nov|
|          | Spending by category      Select a category to show only…|
|          | [==== composition bar, §8.6a groups ====]                |
|          | ■ Rent 5.700,00 € 31 %  ■ Groceries …  ■ Other …         |
|          | Other includes Entertainment 143,88 €, Healthcare 179,94 €|
|          +----------------------------------------------------------+
|          | 298 transactions                         Showing 1 to 50 |
|          | Date ↓ | Description       | Category  | Account | Amount|
|          | 28 Nov | Einkauf REWE      | ■ Groceries| Giro   | −26,00 €|
|          |        | REWE Markt        |           |         |       |
|          | 1 Nov  | Gehaltszahlung    | ■ Income  | Giro   |+4.164,25 €|
|          |          [< Previous]  Page 1 of 6  [Next >]             |
+----------+----------------------------------------------------------+
```

**Filter bar** (§7.27) with four filter triggers (§7.28) and chips (§7.29):

- Categories: all 12 categories in app order, each a checkbox row with marker, name and booking count; categories with no bookings are muted, not hidden.
- Accounts: one checkbox row per account with booking count; closed accounts add "(closed)".
- Period: presets as radio rows that apply at once (All time, Last 7 days, Last 30 days, This month, Last month, This year, Last year, Custom dates), then From and To date fields with "Apply dates".
- Amount: "At least" and "At most" amount fields (§7.40), help "Compares the size of each booking, so income and expenses both match.", Apply (Enter also applies) and Clear.
- Chips: the search term in quotes, each category with its marker, each account, the period, the amount range.

**Summary** (summary strip §7.30; totals cover the whole filtered set, not the current page; hidden when the result is empty):

- Head: "Summary" and the date span of the filtered bookings as meta ("28 May to 28 Nov 2026").
- Cells: Income (`--bk-positive`, `+`, note "13 bookings"); Expenses (`--bk-text`, `−`, note "285 bookings"); Net cash flow (`--bk-primary` when positive, `--bk-text` with `−` when negative, note "26,1 % of income"); Largest expense (`--bk-text`, `−`, note "counterparty, date"). Zero income: `0,00 €` muted with "No income"; Net then notes "Expenses only in this selection".
- Spending by category: category composition bar (§7.31) with the interactive legend and the hint "Select a category to show only its bookings".

**Table** (data table §7.19, edge bleed):

- Head: count as title ("298 transactions"; while filtered "23 of 298 transactions"); meta "Showing 1 to 50".
- Columns (`table-layout: fixed`): Date 120px (`--bk-text-secondary`) | Description (flex: description 500 + counterparty 12px muted, one line each, ellipsis) | Category 168px (8px marker + name) | Account 148px (secondary) | Amount 136px (right).
- All five headers sort; default date, newest first; Amount sorts by magnitude.
- Rows 13px, 10px vertical padding. Amounts DM Sans 500 tabular, full-size cents, explicit sign: income `+4.164,25 €` in `--bk-positive`, expenses `−26,00 €` in `--bk-text`. Never red.
- 50 rows per page; paging scrolls the table head into view.
- Filter, sort and page live in the URL query (`search`, `categories`, `accounts`, `minAmount`, `maxAmount`, `dateFrom`, `dateTo`, `sort`, `dir`, `page`); any filter change resets to page 1.

**Empty result** (filters match nothing): the summary card is hidden; the table card keeps its head ("0 of 298 transactions") and shows the panel-level empty state: search icon, "No transactions match these filters", "Try a longer period or remove a filter. All 298 transactions are still there.", and one secondary small button "Clear all filters" (the direct fix, §7.22). The filter bar and its chips stay visible. With no transactions at all, the page shows the page-level empty state instead ("No transactions yet", primary "Connect your bank").

**Tablet** (641–1279px): sidebar stays. Filter row wraps. Summary 2 × 2 (at 601–820px card width). Table keeps all five columns with narrower widths (date 108, category 148, account 120, amount 120).

**Phone** (640px and below), and any table card under 600px wide:

- Filter bar per §7.27 phone (search full width, triggers 2 × 2, 40px).
- Summary as label/value rows; category legend as a one-column list (§7.31).
- The table becomes the phone transaction list (§7.32): a "Sort" select in the card head (Date newest/oldest first, Amount largest/smallest first, Description/Category/Account A to Z); day headers while sorted by date; the account on line 2 only when more than one account has bookings in the result; the date on line 2 under other sorts.
- Pagination stays at the end of the list (Previous left, page centre, Next right). Bottom tab bar with Transactions active.

### 9.4 Sandbox

Purpose: try what-ifs on the projected balance and see the effect at once. The rules are the cause, the hero is the effect; both stay in view together.

Reference: `prototype/sandbox.html`, `prototype/pages/sandbox.css`.

Desktop (1280px and wider; content max 1120px):

```
+----------+----------------------------------------------------------+
| sidebar  |  Sandbox                    [Scenario  Car and ETF plan v]|
|          |  Try what-ifs on your projected balance. ... this device. |
|          +-----------------------------+----------------------------+
|          | What-ifs  4 of 5 on   [+Add]| Scenario vs baseline 10 yrs | <- hero (violet)
|          | [o] Raise at work  +29.500 €| +31.024 €        After 1 yr |
|          |     +250 € a month, ...     | 163.247 € proj.  After 5 yrs|
|          |     [Per month][Starts]     +----------------------------+
|          | [o] New car        −18.000 €| 10-year projection          |
|          | [o] Cancel McFit    +3.599 €| scenario, baseline, range,  |
|          | [o] ETF savings    +15.925 €| event hairline, end labels  |
|          | [ ] Rent goes up    −8.720 €+----------------------------+
|          |                             | Safety net  [Stronger than  |
|          |                             | baseline] Today/Base/Scen   |
|          |                             |       (sticky column)       |
+----------+-----------------------------+----------------------------+
```

**Layout.**

- Rules card 5/12, results column 7/12. The results column is `position: sticky; top: 24px` when the viewport is at least 880px tall, so the effect stays visible while rules are edited.
- Below 1280px (tablet and phone): one column in the order hero, rules, chart, safety net, plus the sticky result bar (§7.42) while the hero is out of view.

**Header.** Title "Sandbox" (matches the nav; no gradient, no "Simulation mode" badge) with a description line (§7.2): "Try what-ifs on your projected balance. Your real data never changes; scenarios are saved on this device." At the right a menu button (§7.13) "Scenario <name>": the scenarios as radio items, separator, Save as new scenario, Rename, Delete scenario (negative text; not offered for Default). Save and Rename open a dialog with a name field; Delete opens a confirm dialog with a destructive button.

**Hero** (the effect; the page's one saturated tile, §7.4 construction):

- With rules: label "Scenario vs baseline in 10 years" with the date in hero-muted ("Nov 2036"); value = signed difference at month 120 in whole euros (`+31.024 €`, euro sign at hero-cents size); change line `163.247 € projected, instead of 132.222 €`; sub `4 of 5 what-ifs on`.
- Right part: milestones "After 1 year" and "After 5 years", each a signed difference (Sora 600 24px) over `37.978 € instead of 35.001 €` (12px hero-muted); separated from the left by a 1px hero-muted divider. Below 560px hero width the milestones move under the figures (divider on top) and wrap.
- Without rules: label "Projected balance in 10 years", value = baseline balance, change line `24.198 € today, plus your average of +1.139,90 € a month (Jun to Oct 2026)`, sub `Your baseline. Add a what-if to compare.`, milestones show baseline balances.
- Projections are whole euros (a 10-year figure has no meaningful cents).

**What-ifs card** (the cause):

- Head: title "What-ifs", meta `4 of 5 on`, secondary small button "Add what-if" opening a menu of the four types (icon, title, one-line example). Sub (12px muted): "Switch one off to compare. Each shows what it changes in 10 years."
- Rule rows (§7.41) as a divided list inside the one card. **One editor open at a time.** Summaries: `+250 € a month, from Feb 2027`; `−18.000 € once, in Nov 2029`; `Keeps 29,99 € a month`; `300 € a month at 7,0 % a year`.
- Impact = year-10 balance with the rule on minus with it off, everything else unchanged. With the projection model below, the impacts of all switched-on rules add up exactly to the hero difference.
- Editors:
  - Monthly change: "Per month" slider −5.000 to +5.000 € (step 50, filled from the centre, §7.11); "Starts" slider Now to 12 months, value shown as a month (`Feb 2027`).
  - One-time payment: segmented control Money out / Money in + amount field (§7.40); "Happens in" slider Year 1 to 10, value `Year 3 (Nov 2029)`.
  - Cancel a payment: select of detected **fixed** regular payments (variable groups such as groceries or dining are left out: they cannot be cancelled), **largest first**, one entry per payee (`McFit GmbH, 29,99 € a month`); help "Fixed monthly payments found in your transactions, largest first." With none detected: help "No regular payments found yet. Sync more transactions to fill this list."
  - Invest monthly: "Per month" slider 0 to 5.000 €; "Yearly return" slider 0 to 12 % (step 0,5); help "Moved from your balance into an investment each month. The impact is the return it earns."
- Rule names come from creation (type default: "Monthly change", "One-time payment", "Cancel <payee>", "ETF investment"; or the stored name). Renaming a rule is out of scope.
- Adding a rule appends it with its editor open (closing any other), scrolls it into view and focuses its first control. Defaults: Monthly change +200 € from now; One-time payment −5.000 € in year 2; Cancel the smallest payment not yet cancelled (the last in the list); Invest 300 € a month at 7 %.
- Removing a rule shows a toast "Removed <name>" with Undo (6 s, §7.16).
- Footer (12px muted, hairline above): "Baseline: your average monthly cash flow from Jun to Oct 2026."

**No rules.** The card shows "Add your first what-if" (subhead), one line of guidance, and the four types as starter suggestions (§7.45). The head "Add what-if" button is hidden while the starters show. The hero, chart and safety net show the baseline, so the page still answers "where am I heading".

**Not enough history** (fewer than 3 complete months): page-level empty state (§7.22): "Not enough history yet", how many complete months exist and when to check back, secondary button "View transactions". The scenario menu is hidden.

**10-year projection chart.**

- Head "10-year projection", meta "Nov 2026 to Nov 2036"; sub explains the shaded range. Legend: Scenario, Baseline, Likely range.
- Monthly resolution (121 points), drawn at the measured size, 11px text, chart area min 260px (220px on phone).
- Scenario: `--bk-net` 2.5px line with its ±1σ√m range at 12 %. Baseline: `--bk-spend` 2px line. Below zero the scenario line turns `--bk-negative` (worse state).
- Y-axis follows the balance-history domain rule (§8.6); no area fill under lines.
- One-time rules: event hairline (§7.55), labelled `New car −18.000 €`.
- End labels `Scenario 163.247 €` / `Baseline 132.222 €` with the 14px collision pass; under 240px plot width they move into the legend as values.
- X labels: "Now" plus "Year N" every year when a year slot is 58px or wider, every 2nd year from 22px, otherwise every 5th.
- Hover: crosshair and tooltip with month, scenario, baseline, signed difference.
- Without rules: baseline line and its range only, no legend.

**Safety net card.** Title + status badge at the right: "Stronger than baseline" (positive), "Weaker than baseline" (negative), "Same as baseline" (muted; within 0,05 months). Sub: months of average spending the balance covers, today and in 10 years. Comparison bars on one scale (§7.56): Today (`--bk-text-muted`), Baseline (`--bk-spend`), Scenario (`--bk-primary-fill`), each with `50,3 months`. Note: the average monthly spending used and its span. Without rules: Today and In 10 years, no badge.

**Projection model** (required for this design; §13):

- Baseline = balance + mean monthly net × month, mean over complete months (§5.5); range = σ × √month. It is the same projection as Insights card 1 (same months, same mean, same range), so the Sandbox baseline and the Insights projection always show the same 10-year figure. Other example figures in this section (31.024 €, 163.247 €, 132.222 €) were taken before the complete-months rule and are illustrative; the build computes them from the Jun to Oct mean.
- Monthly change adds its amount from its start month. A cancelled payment adds its amount every month. A one-time payment applies at month `year × 12`.
- An investment rule moves its contribution from the balance into a pot each month (the total does not change); only the pot earns `rate / 12` per month, and only that return changes the total.

**Phone** (640px and below): one column, 16px gutter, 12px gaps, 16px card padding. Header: title and description full width, scenario button full width below. Hero value steps to 36px below 400px hero width; milestones under the figures. Editor fields in one column. Chart shows the value legend instead of end labels. The sticky result bar sits directly above the bottom tab bar (Sandbox active); toasts sit above the bar. Nothing is dropped.

### 9.5 Assistant

A chat about the person's own money. The answer is the content; every figure in it can be traced back to the transactions it came from.

Reference: `prototype/assistant.html` (`?state=conversation | empty | streaming | error | unconfigured | nodata`, `?theme=light`, `?menu=profiles`), `prototype/pages/assistant.css`.

Desktop and tablet:

```
+----------+----------------------------------------------------------+
| sidebar  | Assistant [Gemini Flash gemini-2.5-flash v]      [Clear] |  <- header, fixed
|          |                                                          |
|          |                       [How much did I spend on ...?]     |  <- thread: the only
|          | +-------------------------------------+          14:31   |     scroll area
|          | | answer prose with 916,48 €          |                  |
|          | | ---------------------------------   |                  |
|          | | How I got this v                    |                  |
|          | | Searched your transactions: 14 ...  |                  |
|          | +-------------------------------------+                  |
|          | 14:31 [copy]                                             |
|          |                    [Why was my spending so high ...?]    |
|          | +-------------------------------------+                  |
|          | | prose                               |                  |
|          | | Spending per month  Jun to Nov 2026 |                  |
|          | | [column chart + avg line]           |                  |
|          | | View data v                         |                  |
|          | | How I got this v  2 lookups ...     |                  |
|          | +-------------------------------------+                  |
|          | [error callout, only when there is an error]             |  <- bottom block, fixed
|          | [ Ask about your finances                       (^)/(■)] |
|          | AI answers can be wrong. Check important figures.        |
+----------+----------------------------------------------------------+
```

**Layout:** full-height page layout (§7.43). Header, thread and bottom block share the dashboard content box (max 1120px + 32px sides), left-aligned. Edges line up: left = page title, answers, composer; right = Clear, user bubbles, send button. No rule under the header (§2 item 2).

**Header** (fixed height, 72px desktop, 68px phone):

- Title "Assistant", then the profile switcher, then Clear pushed right.
- **Profile switcher** (two or more AI profiles): menu button (§7.13, 264px menu): caption "AI profile", one radio row per profile (name 14px, model 12px muted, check on the active one), separator, "Manage profiles" (gear) linking to Settings. The button label is the profile name plus the model in `--bk-text-muted` 400. Switching shows a toast. **One profile only:** the model as plain 13px muted text, no button. Model names are never monospace and never in a badge.
- **Clear:** ghost small button, trash icon + "Clear"; icon only on phone (40px, `aria-label`). Disabled when the thread is empty. Confirm dialog (§7.14): "Clear this conversation?" / "This cannot be undone." / Cancel, Clear (destructive).
- Not configured: the switcher is replaced by a warning badge "Not configured"; Clear is hidden.

**Messages:** chat message bubbles (§7.26), no avatars.

- Amounts in prose are unsigned and in the default text colour; amounts in tables are signed (§5), income in `--bk-positive`.
- Tables in answers (markdown tables, "View data", evidence) are compact tables (§7.47).
- Dates use `28 Nov 2026` (§5.3), never `28.11.2026`.

**Inline chart** (inside the answer, below a hairline):

- Head: title (subhead) + meta in 12px muted ("Jun to Nov 2026"), no pill. Chart 200px tall (180px on phone), full answer width, drawn at its measured size, 11px text.
- Marks per §8: columns max 24px with 3px rounded data end, zero baseline `--bk-chart-axis`, gridlines `--bk-chart-grid`, compact y labels ("3k") in a 30px left gutter. Spending in `--bk-spend`; the month the question is about in `--bk-spend`, others in `--bk-spend-soft`, its month label in `--bk-text` 500, and it is the only column with a value label. An average line is dashed 1.5px `--bk-text`, labelled "avg" in a reserved 30px right gutter, computed over complete months (§5.5). One series: no legend.
- "View data" (secondary text button with table icon and chevron) toggles a compact table of the same numbers with an Average footer row.
- A chart whose spec fails to parse shows "Could not render this chart." (warning icon) followed by the data as a list.
- Stat-type visualisations use the stat value treatment (Sora 600 28px, cents 0.72em) inside the answer, without an extra border.

**Evidence: "How I got this"** — provenance disclosure (§7.37), the last part of every answer that used tools:

- **Collapsed by default**, with the always-visible summary line ("Searched your transactions: 14 found, 1 to 28 Nov 2026", or "2 lookups in your transactions").
- Expanded: one block per tool call: step row (§7.46) with label and detail, the applied filters line, then the rows table: wide answers (container 480px or wider) Date | Payee (description as a muted second line) | Category (8px marker + name) | Amount; narrow: Payee (second line "17 Oct 2026, Transport") | Amount. First 5 rows, then "Show all 10 rows". A truncated tool result adds the info note.
- A failed lookup inside an otherwise complete answer shows as an error step plus one line at the top of the answer: "This answer may be missing data from one lookup."

**Working and streaming:**

- While a tool runs, the answer bubble shows the step list live; before any tool or text, one "Thinking…" row (elapsed shown from 3 s).
- When text arrives the step list folds into "How I got this" and the prose streams in with the solid caret.
- The **loading ring is the only looping motion** on the page (§10); it stops under `prefers-reduced-motion`. No typing dots, no blinking caret, no entrance animation on messages.
- While answering: textarea disabled ("Answering…") and the send button becomes **Stop** (§7.44). Stopping keeps the text that has arrived and marks the answer "Stopped" (muted, no warning colour: the person chose it).
- An answer cut off by an error ends with "Response was interrupted".

**Error callout** (tinted callout §7.36, negative tone): in the bottom block, directly above the composer (never at the top of the thread, where a long conversation would scroll it away). Title 14px from the error map ("Request limit reached", "AI provider busy", "Failed to get a response"), description 13px secondary, actions at the right: secondary small "Retry" (disabled with a live countdown, "Retry in 23 s", when the provider sent `retryAfter`) and a dismiss icon button. Phone: actions wrap under the text. `role="alert"`.

**Composer** (§7.44) with Send / Stop, footer disclaimer and character counter.

**Empty conversation:** centred in the thread: "What would you like to know?" (Sora 600 17px), one line of description (14px secondary, max 460px), six starter suggestions (§7.45, two columns, max 720px; 640px on tablet). Under them a privacy line (12px muted): "Your data stays on this device. The assistant only sees the figures it looks up to answer you." Selecting a suggestion sends it at once; the composer stays visible.

**Page-level states** (priority: not configured, then no transactions, then the chat). Both replace thread and bottom block with the page-level empty state (§7.22), centred under the header.

| State           | Icon                  | Title                 | Description                                                                                                                                                                   | Action                        |
| --------------- | --------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| No AI provider  | chat bubble with dots | Set up an AI provider | Add an API key and choose a model in Settings, then ask anything about your finances. Your data stays on this device; the assistant only sees what it looks up to answer you. | Primary "Go to Settings"      |
| No transactions | bank                  | No financial data yet | Connect your bank and run a first sync, so the assistant has transactions to look at.                                                                                         | Secondary "Connect your bank" |

Loading the page status: the header renders at once; the thread shows nothing for the first 300 ms, then a centred loading ring.

**Phone** (640px and below):

```
+------------------------------+
| Assistant [Gemini Flash v] [T]|  <- header 68px
|        [user question]       |
| +--------------------------+ |  <- thread scrolls
| | answer, chart 180px,     | |
| | evidence (2-col table)   | |
| +--------------------------+ |
| [ Ask about your fin...  (^)]|  <- bottom block, directly above the tab bar
| AI answers can be wrong. ... |
+------------------------------+
| Dash | Ins | Tx | Sand | More|  <- More is current
+------------------------------+
```

- The shell becomes a column: main (header, thread, bottom block), then the tab bar as a static last row (§7.43). 16px gutters.
- The switcher shows the profile name only; its menu spans the header width (16px from each edge). Clear is icon-only.
- Answers full width; user bubbles 85 %. Evidence tables switch layout through the answer's container width.
- The Assistant is reached through More (§9.8), so More is the current tab.

**Accessibility:**

- Thread: `role="log"`, `aria-live="polite"`, `aria-relevant="additions"`, focusable. Each message is an `article` labelled with speaker and time; an answer in progress has `aria-busy="true"`.
- Charts: `role="img"` with an `aria-label` that states every value; "View data" is the non-visual equivalent.
- Disclosures and the switcher use `aria-expanded` / `aria-controls`; the menu closes on Escape and outside click and returns focus to its button.
- Direction is never colour alone: amounts in tables carry signs; steps carry icons and words.

### 9.6 Settings

Four sections, in this order: **Bank connection**, **Accounts**, **AI assistant**, **Preferences**. Each is a settings section (§7.33): intro and one panel.

Reference: `prototype/settings.html`, `prototype/pages/settings.css`.

```
Desktop (viewport 1280px and wider)
+----------+----------------------------------------------------------+
| sidebar  |  Settings                                                |
|          |  Bank connection, accounts and the AI assistant. ...     |
|          +----------------+-----------------------------------------+
|          | Bank connection| [DKB  Deutsche Kreditbank   (Connected)]|
|          | intro text     | Last sync | Result | Session cookie     |
|          |                | [Sync now]            View sync history |
|          |                |-----------------------------------------|
|          |                | Replace session cookie / description    |
|          |                | [textarea, show/hide]                   |
|          |                | > How do I get my session cookie?       |
|          |                |            [Test connection] [Save]     |
|          |                |-----------------------------------------|
|          |                | lock  Stored on this computer ...       |
|          +----------------+-----------------------------------------+
|          | Accounts       | account rows (name, type + masked IBAN, |
|          |                | status badge, inline question or menu)  |
|          +----------------+-----------------------------------------+
|          | AI assistant   | Profiles               [+ Add profile]  |
|          |                | profile rows, inline add/edit form      |
|          +----------------+-----------------------------------------+
|          | Preferences    | Theme        [Dark | Light]             |
|          |                | Demo data                    [switch]   |
+----------+----------------+-----------------------------------------+
```

**Layout.** Page header with a description line (§7.2). Sections per §7.33 (intro in a 240px column at 1280px and wider, stacked below). Content max width 1120px.

**Bank connection** — connection status block (§7.35):

| State         | Badge                             | Block content                                                                                                                                                                                        | Actions                                                                                                                                     |
| ------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Not connected | muted, "Not connected"            | Subtitle "Paste a session cookie to connect." The form label is "Session cookie"                                                                                                                     | Test connection, Save cookie (disabled until text is pasted)                                                                                |
| Connected     | positive, check, "Connected"      | Facts: Last sync (date, time, relative), Result (accounts, new transactions), Session cookie (saved date, last 4 characters)                                                                         | Sync now (primary small), "View sync history" text link                                                                                     |
| Syncing       | info, loading ring, "Syncing"     | Progress line ("Fetching transactions for Tagesgeldkonto", "Account 2 of 2") + meter (§7.25)                                                                                                         | Sync now disabled, reads "Syncing…"                                                                                                         |
| Sync failed   | negative, x-circle, "Sync failed" | Negative tinted callout (§7.36): friendly title and description, "Technical details" disclosure with the raw message in a log box (§7.38). Facts: Last attempt, Last successful sync, Session cookie | In the callout: the fix first (session expired: "Paste new cookie", primary), then "Retry sync" (secondary). "View sync history" link below |

- Friendly wording comes from the existing error mapping (network: "Bank not reachable"; 401 or session: "Session expired"; missing credentials: "No bank connected"; 500: "Bank system error"). Never "Error" alone.
- Cookie field (stacked row): `--bk-font-mono` 12px textarea (monospace for the value only, min 88px), show/hide icon button inside at the top right, write-only help under it ("The saved cookie is never shown again."). "How do I get my session cookie?" is a disclosure (§7.37) with a numbered list (`.bk-ol`, a real sequence) and a muted closing note.
- "Test connection" (secondary) and "Save cookie" (primary) right-aligned below the field, disabled until something is pasted.
- Footer note (lock icon): "Stored on this computer only. BanKing sends it to DKB and nowhere else."

**Accounts** — entity rows (§7.34):

- Row: 36px type tile, name, meta "Checking, DE89 •••• •••• 4400".
- Active: no badge; kebab menu with "Mark as closed".
- Not returned by the bank (`lastSeenAt` older than the last sync): warning badge "Not seen since 12 Nov 2026" and the inline question "DKB stopped returning this account. Has it been closed?" with [Mark as closed] [Keep active].
- Closed: muted row, muted badge "Closed", meta adds "closed 3 Mar 2026", [Reactivate] button. No strikethrough.
- Closing and reactivating both confirm in a dialog (§7.14). Closing uses the primary button (it is reversible and deletes nothing).

**AI assistant** — panel head "Profiles" with [+ Add profile] (secondary small); entity rows:

- Row: provider tile, name, positive badge "Active" on the active profile, meta "Anthropic, claude-sonnet-4-5, key ends in …x7Qa". Actions: [Set active] (secondary, inactive profiles only), [Test], [Edit] (ghost with text).
- **Add and edit happen inline in the panel, never in a dialog:** "Add profile" opens a "New profile" form at the end of the list; "Edit" opens the form under its row (§7.34). Fields in two columns from 600px panel width: Provider (select), Model (combobox §7.39), API key (or Base URL for Ollama), Name (optional).
- OpenAI shows "Use a custom endpoint (Groq, OpenRouter and others)" as a disclosure. Ollama shows Base URL and an info callout "Nothing leaves this computer while the URL points at your own machine."
- Form footer: help left ("Save the profile to test its connection."), then Cancel (ghost), Test connection (secondary, disabled until saved), Save (primary).
- **Delete sits inside the edit form**, as a destructive text button at the far left of the footer, separated from Save. It confirms in an alert dialog with a destructive button. Disabled when only one profile is left; a tooltip explains why.
- No profile yet: panel-level empty state with one primary button "Add profile" (the direct fix, §7.22).

**Preferences:** Theme as a segmented control Dark | Light (§7.12); Demo data as a switch (§7.10) with a description saying that syncing pauses while demo data is on. Both mirror the sidebar controls and stay in step with them. On phone this section is where theme and demo data live; the More sheet links here (§9.8).

**Phone** (640px and below): one column; intros above panels; rows per §7.33 phone; row actions wrap under the text, indented 48px. Bottom tab bar with **More** active.

### 9.7 Sync history

Reference: `prototype/sync-history.html`, styles in `prototype/pages/settings.css`.

```
+----------+----------------------------------------------------------+
| sidebar  |  Sync history                               [Sync now]   |
|          |  Every sync with DKB, newest first. ...                  |
|          +-------------------+-------------------+------------------+
|          | Last successful   | Successful runs   | New transactions |
|          | 1 min ago         | 87,5 %            | 57               |
|          | 28 Nov 2026, 14:32| Last 30 days: ... | Last 30 days ... |
|          |                   | [run strip, 24px] |                  |
|          +-------------------+-------------------+------------------+
|          | Runs  30 Oct to 28 Nov 2026   [All runs | With errors (3)]|
|          | Started          | Status      | Duration | Acc | Fetched | New |
|          | 28 Nov 2026,14:32| (Succeeded) |   4,1 s  |  2  |   312   |  12 |
|          | 27 Nov 2026,18:40| (Failed)    |   1,2 s  |  –  |    –    |   – |
|          |   [tinted callout: title, description, raw message, action]   |
|          | Showing 12 of 24 runs          Previous  Page 1 of 2  Next    |
+----------+----------------------------------------------------------+
```

**Header.** Title, description line (§7.2) "Every sync with DKB, newest first.", "Sync now" (secondary) at the right.

**Summary** (three cards; window: the **last 30 days**):

- Last successful sync: stat value as relative time ("1 min ago"), sub-line with the exact date and time.
- Successful runs: percentage (stat size, `%` de-emphasised as in §5), sub-line "Last 30 days: 21 of 24 succeeded, 1 partial, 2 failed", run strip (§7.54) below.
- New transactions: count, sub-line "Last 30 days. Bookings already stored are skipped."
- Layout: three across on desktop and tablet; on phone the first card spans both columns and the other two sit side by side (values 24px).

**Runs table** (data table §7.19, card with padding 0):

- Head: title "Runs", span as plain meta ("30 Oct to 28 Nov 2026"), segmented filter "All runs | With errors (3)" (§7.12).
- Columns: Started (date and time, 500; second line 12px muted "DKB, 1 min ago"), Status, **Duration** (only when the sync records store a duration, `durationMs`; otherwise the column is omitted), Accounts, Fetched, New. Numbers right-aligned, tabular. A failed run shows "–" (muted) for counts, not 0.
- Status badge, always icon + word: Succeeded (positive, check), **Partial** (warning, triangle; shown only once the sync records a partial run), Failed (negative, x-circle).
- A run with an error owns a detail row (§7.19) holding a tinted callout (§7.36): negative for failed, warning for partial; friendly title (14px 500), one-sentence description, the raw message in a log box (§7.38) with Copy, and the fix when there is one ("Open settings" for an expired session).
- Pagination: count left ("Showing 12 of 24 runs"), Previous / Page X of Y / Next right.
- Cells padding `--bk-sp-4` (`--bk-sp-5` at the outer edges); `--bk-sp-3` below 1280px so six columns fit the tablet content width.

**Phone:** the table becomes list rows (same data, no horizontal scroll): line 1 date and time + status badge; line 2 (12px muted) "DKB, 1 min ago, took 4,1 s" (duration only when recorded); line 3 (13px secondary) "12 new of 312 fetched, 2 accounts" (new count in `--bk-text` 500). The callout sits under its row. Pagination stacks (count above, controls below). Bottom tab bar with More active.

**States.**

- No run yet: page-level empty state replaces summary and table: "No syncs yet", "Connect your bank in Settings, then run your first sync. Each run will be listed here with its result.", primary "Connect your bank".
- Filter with no match: panel-level empty in the card ("No runs with errors", "Every sync between 30 Oct and 28 Nov 2026 went through."), no button (the segmented filter is right above it).

### 9.8 Phone layout

All pages stack vertically (§9.1a is the reference). The sidebar is hidden and replaced by the bottom tab bar (§7.1): **Dashboard, Insights, Transactions, Sandbox, More**. Assistant, Settings and Sync history live under More; on those pages More is the current tab.

The **More sheet** (bottom sheet: `--bk-floating`, top radius `--bk-r-md`, lg shadow, above the tab bar, closes on Escape, outside tap and selection):

- Links (48px rows, icon 20px + label 14px): Assistant, Settings, Sync history.
- Sync status line (green dot + "Synced 1 min ago") with a "Sync now" secondary small button.
- A "Preferences" link to the Preferences section in Settings (theme, demo data). The sheet does not duplicate those switches.
- `role="dialog"` with `aria-modal="true"`, labelled "More"; focus moves into the sheet and returns to the More tab.

---

## 10. Motion

| Trigger                  | Element                             | Animation            | Duration       | Easing                     |
| ------------------------ | ----------------------------------- | -------------------- | -------------- | -------------------------- |
| Data load                | Hero balance                        | Count up 0 to value  | 600ms          | cubic-bezier(0.16,1,0.3,1) |
| Data load                | Sparklines                          | Draw left to right   | 500ms          | same                       |
| Data load                | Average bars                        | Rise from baseline   | 400ms          | same                       |
| Month/filter change      | All data                            | Cross-fade           | 300ms          | ease                       |
| Theme switch             | Colours                             | Transition           | 250ms          | ease                       |
| Hover on card            | Card border                         | Brighten slightly    | 150ms          | ease                       |
| Work in progress         | Loading ring (16px, `--bk-primary`) | Rotate 360°, looping | 900ms per turn | linear                     |
| Disclosure / rule editor | Chevron                             | Rotate (90° or 180°) | 150ms          | ease                       |

**Rules:**

- Nothing on a timer. No floating, pulsing, or breathing animations, no typing dots, no blinking caret.
- **Loading ring:** the only looping motion besides the skeleton pulse (§7.23). It rotates only while work is running (an Assistant answer, a sync, a page status load) and stops when the work ends. On the Assistant page it is the only moving element.
- `prefers-reduced-motion: reduce` disables all animation (instant transitions, 0.7 opacity on skeletons). The loading ring stops and stays visible as a static ring; the text beside it ("Syncing", "Thinking…", elapsed seconds) carries the state.
- Motion is for data load and user interaction only. No entrance fade-and-slide on page blocks or chat messages.

---

## 11. Contrast table

| Pair                                                                 | Surface               | Theme | Ratio         | Passes                                                                   |
| -------------------------------------------------------------------- | --------------------- | ----- | ------------- | ------------------------------------------------------------------------ |
| `--bk-text` on panel                                                 | `#161822`             | Dark  | 14.2:1        | AAA                                                                      |
| `--bk-text` on panel                                                 | `#FFFFFF`             | Light | 19.4:1        | AAA                                                                      |
| `--bk-text-secondary` on panel                                       | `#161822`             | Dark  | 5.7:1         | AA                                                                       |
| `--bk-text-secondary` on panel                                       | `#FFFFFF`             | Light | 7.5:1         | AA                                                                       |
| `--bk-text-muted` on panel                                           | `#161822`             | Dark  | 4.5:1         | AA                                                                       |
| `--bk-text-muted` on panel                                           | `#FFFFFF`             | Light | 4.9:1         | AA                                                                       |
| `--bk-primary` on panel                                              | `#161822`             | Dark  | 6.0:1         | AA                                                                       |
| `--bk-primary` on panel                                              | `#FFFFFF`             | Light | 6.1:1         | AA                                                                       |
| `--bk-primary-fg` on `--bk-primary-fill`                             | --                    | Dark  | 4.4:1         | AA (large text, 14px 500wt buttons)                                      |
| `--bk-primary-fg` on `--bk-primary-fill`                             | --                    | Light | 6.1:1         | AAA                                                                      |
| `--bk-hero-fg` on hero                                               | `#7C5CFC`             | Dark  | 4.4:1         | AA (hero label is 13px 500wt; value is 56px)                             |
| `--bk-hero-fg` on hero                                               | `#6344E0`             | Light | 6.1:1         | AAA                                                                      |
| `--bk-positive` on panel                                             | `#161822`             | Dark  | 8.8:1         | AAA                                                                      |
| `--bk-positive` on panel                                             | `#FFFFFF`             | Light | 5.5:1         | AA                                                                       |
| `--bk-negative` on panel                                             | `#161822`             | Dark  | 5.5:1         | AA                                                                       |
| `--bk-negative` on panel                                             | `#FFFFFF`             | Light | 5.5:1         | AA                                                                       |
| `--bk-text-secondary` on `--bk-negative-bg` (callout)                | `#2A1010`             | Dark  | 5.6:1         | AA                                                                       |
| `--bk-text-secondary` on `--bk-negative-bg` (callout)                | `#FEF2F2`             | Light | 5.9:1         | AA                                                                       |
| `--bk-text-secondary` on `--bk-warning-bg` (callout)                 | `#231905`             | Dark  | 5.5:1         | AA                                                                       |
| `--bk-text-secondary` on `--bk-warning-bg` (callout)                 | `#FFFBEB`             | Light | 6.2:1         | AA                                                                       |
| `--bk-text-secondary` on `--bk-panel-alt` (day header, info callout) | `#1E2030`             | Dark  | 5.1:1         | AA                                                                       |
| `--bk-text-secondary` on `--bk-panel-alt`                            | `#F0F1F5`             | Light | 5.7:1         | AA                                                                       |
| `--bk-text-muted` on `--bk-panel-alt`                                | `#1E2030` / `#F0F1F5` | Both  | 3.4:1 / 3.5:1 | Fails for text: never put muted text on `--bk-panel-alt` (use secondary) |
| `--bk-warning` icon on `--bk-warning-bg`                             | `#FFFBEB`             | Light | 3.1:1         | Icons only (3:1 non-text)                                                |
| `--bk-spend` on panel                                                | `#161822`             | Dark  | 7.17:1        | AAA                                                                      |
| `--bk-spend` on panel                                                | `#FFFFFF`             | Light | 5.99:1        | AA                                                                       |
| `--bk-spend-soft` on panel                                           | `#161822`             | Dark  | 3.95:1        | Marks only (3:1 non-text)                                                |
| `--bk-spend-soft` on panel                                           | `#FFFFFF`             | Light | 3.22:1        | Marks only (3:1 non-text)                                                |
| `--bk-income-soft` on panel                                          | `#161822`             | Dark  | 4.79:1        | Marks only (3:1 non-text)                                                |
| `--bk-income-soft` on panel                                          | `#FFFFFF`             | Light | 3.07:1        | Marks only (3:1 non-text)                                                |
| `--bk-net-soft` on panel                                             | `#161822`             | Dark  | 3.44:1        | Marks only (3:1 non-text)                                                |
| `--bk-net-soft` on panel                                             | `#FFFFFF`             | Light | 3.23:1        | Marks only (3:1 non-text)                                                |

**Focus.** One global focus ring: 2px solid `--bk-primary-fill` with a 2px offset. Inputs, textareas and the select trigger use an offset of -1px. It is set once in the base layer of `globals.css`; components never set `outline-none`.

---

## 12. Do / don't checklist

### Do

- Use the money format consistently: explicit `+`/`−`, de-emphasised cents in stats/hero.
- Let expenses use default text colour with `−`; spending marks use azure `--bk-spend`; reserve red for a change for the worse or a worse state.
- Follow the change-indicator rule (§5.4): % normally, absolute € when the previous value is under 100 €, the sign flipped or the % exceeds 999 %, pp for rates, nothing without previous data; "vs Oct" on each indicator.
- Group categories with the one shared rule (§8.6a) so the Sankey, category list and phone bar show the same amounts.
- Give every stat tile the same 64px full-width graphic slot.
- Start column charts at zero; give balance line charts a clean non-zero minimum and no area fill.
- Align card bottoms within each row; let chart areas fill the row height.
- Draw charts at their measured size; keep all text at 11px or larger at every breakpoint.
- Check desktop 1440, tablet 1024 and phone 390 in both themes: no horizontal scroll, no clipped figures, no overlapping labels.
- Use the closed type scale (11, 12, 13, 14, 24, 28, 36, 56).
- Keep spacing on the 4px grid.
- Use sentence case for all labels and headings.
- Show one page-level empty state when there is no data at all.
- Use semantic colours for income/expense charts: income green, spending azure (`--bk-spend`), net violet.
- Use de-DE number formatting: `25,7 %` with space before `%`.
- Use `28 Nov 2026` date format.
- De-emphasise cents in stat tiles and hero figures; full-size cents in tables.
- Keep chart marks thin (max 24px bars, 2px lines).
- Use tabular-nums in table columns, proportional elsewhere.
- Provide explicit signs so direction is never colour-alone.
- Keep category colours fixed to their categories regardless of filters.
- Always show a legend for 2+ chart series.
- Use one panel construction everywhere: `--bk-panel` bg, 1px `--bk-border`, 12px radius.
- Average, project and measure coverage over complete months only, and state the months used ("Jun to Oct 2026") (§5.5).
- Show errors and warnings inside cards as tinted callouts with the fix first (§7.36).
- Give a panel-level empty state a button only when it is the direct fix (§7.22).
- Show every row of a list in a card, or paginate; no inner scroll.
- Keep provenance visible: an AI answer's "How I got this" summary line is always shown, the detail collapsed.
- Write amounts in prose unsigned; sign them in tables.
- Place a destructive action apart from the main actions (destructive text button at the far left of a form footer) and confirm it.
- Edit settings items inline in the panel; one inline form and one Sandbox rule editor open at a time.
- Give sliders a 24px touch area and fill bipolar sliders from the centre.
- Use the zone meter for one value on a scale, comparison bars on one shared scale for a few values.
- Keep filters visible as chips while they apply, and keep them visible above an empty result.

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
- Don't use gauges, dials or rings; never print a figure twice in its own graphic; no glowing gauges.
- Don't put a scrolling list inside a card.
- Don't put sparkle, robot or avatar tiles in front of AI answers.
- Don't nest a bordered error box inside a card, and don't mark a callout with a side bar.
- Don't average in an incomplete month.
- Don't use monospace outside code in chat, the log box and the cookie field; don't load DM Mono.
- Don't use typing dots, blinking carets or any looping motion other than the loading ring and the skeleton pulse.
- Don't put muted text on `--bk-panel-alt`.
- Don't draw a smoothed line through daily data.

---

## 13. Engineering notes for implementation

Data and engine changes the designs in §9.2–§9.7 depend on. Paths are relative to the repository root.

### 13.1 Sandbox projection model (`src/lib/stats/sandbox-projector.ts`)

**Status: implemented** (W06, per-rule pots; ETF overstatement fixed).

- **Investment fix.** Today `computeRecurringDelta` adds an investment rule's `amount` to the balance as a deposit and `computeInterest` applies `annualRate / 12` to the whole previous balance. Both are wrong for §9.4. Required: each investment rule keeps its own pot. Each month the contribution moves from the balance into the pot (the total does not change); the pot earns `annualRate / 12`; only that return changes the total. Total = balance + all pots.
- **Per-rule impact** = year-10 total with the rule on minus with it off, everything else unchanged. With independent pots the impacts of all enabled rules add up exactly to the hero difference; add a unit test for this.
- A one-time rule applies at month `targetYear × 12`; month 120 is the 10-year point; milestones at months 12 and 60.
- Baseline mean monthly net and σ (range = σ × √month) over complete months only (§13.2).
- Return monthly resolution (121 points) for the chart, not only yearly marks.

### 13.2 Complete-months rule (`src/lib/stats`)

**Status: implemented** (W02, `completeMonths` helper; results carry the months used).

- Add one helper (for example `completeMonths(transactions, today)`) that returns the complete months in the data: a month counts when the data covers it from its first to its last day. It drops a partial first month and the incomplete current month, caps at six, and returns the list so the UI can print the span.
- Use it in every average, baseline, projection and coverage figure: `calculateMonthlyAverages`, `selectProjectionWindow`, `calculateBalancePrediction`, `calculateEmergencyFund` (average spending), `calculateExpenseVolatility`, `calculateBudgetSplit`, the weekday profile, the expense-to-income average marker, the Sandbox baseline, and averages the Assistant's tools report.
- The incomplete current month stays available as its own figure (period totals, monthly columns).
- Each result carries the months used (`monthsUsed: string[]` or first/last month) and the count, for the "5-month avg" labels and the "not enough history" states (fewer than 3).

### 13.3 Regular payments (`detectRecurring` in `src/lib/stats/categories.ts`)

**Status: implemented** (W06, merge by normalised payee inside `detectRecurring`).

- **Merge by counterparty:** one group per normalised payee. Today amount clusters for the same payee come out as separate groups, and `src/app/(dashboard)/sandbox/page.tsx` merges them ad hoc. Move the merge into `detectRecurring` (sum of the clusters' monthly amounts, all transactions kept) and remove the page-level dedupe, so Insights, Sandbox and the Assistant tool (`src/lib/ai/tools/get-recurring-expenses.ts`) agree.
- Separate expense and income groups (income never appears in the regular-payments table or the Sandbox cancel list).
- Sort by monthly amount, largest first (today: by occurrence count).
- Each group exposes payee, category, average amount, interval in days and occurrence count.

### 13.4 Transaction summary (`src/lib/stats/transaction-summary.ts`)

**Status: implemented** (W06 summary fields; URL filter state in W21).

- `computeTransactionSummary` runs on the whole filtered set (never one page).
- Add: `incomeCount`, `expenseCount`, the date span of the set (`firstDate`, `lastDate`), net as a share of income (null without income), and the spending by category in §8.6a groups through the shared grouping function (one function for Sankey, category list, phone bar and the composition bar).
- Booking counts per category and per account for the filter popovers.
- Filter, sort and page state in the URL (`search`, `categories`, `accounts`, `minAmount`, `maxAmount`, `dateFrom`, `dateTo`, `sort`, `dir`, `page`). Amount sort stays by magnitude.

### 13.5 Sync records (`SyncMetadataSchema` in `src/lib/banking/types.ts`, `src/lib/banking/sync.ts`)

**Status: implemented** for `durationMs` and `partial` runs (W06); sync history UI in W29. Live per-account progress: not part of the build, the block shows the loading ring.

- Add optional `durationMs`, measured in `sync.ts`. The Duration column and "took 4,1 s" appear only for records that have it.
- `status: "partial"` exists in the schema, but `sync.ts` writes only `success` and `error`. Write `partial` when some accounts synced and others failed, with the per-account error text. The Partial badge, the partial mark in the run strip and the partial count appear only once records carry it.
- Sync progress for the Settings "Syncing" state ("Account 2 of 2", current account name). Without progress events the block shows the loading ring and "Syncing…" without a meter.
- Summary figures over the last 30 days of records.

### 13.6 Insights calculations

- Median daily spending over the last 30 calendar days; days without spending; biggest day with its bookings; income days with amounts.
- Weekday profile: average per day with spending, weekday versus weekend, also without regular payments (uses §13.3).
- Volatility: per-month deviation from the average and the ±1σ band (complete months).
- Safety net: months of cover = total balance ÷ average monthly spending (complete months).
- Budget split: deficit mode when spending exceeds income (split of spending, deficit amount).
- Projection: likely range per year and the confidence flags (fewer than 6 complete months, volatile cash flow).

### 13.7 Assistant

**Status: implemented** for Stop (composer button, partial text kept and marked stopped), step list and evidence (W04, W24, W25). Verified with mocked streams; no live AI provider was available in the dev environment.

- **Stop:** abort the streaming request from the composer (an `AbortController` passed to the stream), keep the text that arrived and mark the message as stopped.
- Tool-step events with a label, a detail line and elapsed time, for the live step list.
- Evidence payload per tool call: applied filters, returned rows, total versus shown counts (for "Showing 50 of 213").
- Profile switching from the header (list profiles, set active); with one profile the header shows its model only.
- Keep `retryAfter` from provider errors for the countdown.
- Prose formatting: amounts in prose unsigned; signed in tables. Dates `28 Nov 2026`.

### 13.8 Settings

**Status: implemented** for the session cookie: only the saved date and the last 4 characters reach the client (W27); AI profile inline forms in W28.

- Accounts: "Not seen since" uses `lastSeenAt` (exists) compared with the last successful sync; "Mark as closed" and "Reactivate" set `status`.
- Session cookie: store the saved date and the last 4 characters (or derive them without returning the value to the client); the value itself is write-only.
- AI profiles: inline create, edit, delete (delete refused for the last profile), test connection for a saved profile.

### 13.9 Styles and tokens (`banking.css`)

**Status: implemented** in `src/app/globals.css` and `src/styles/bk/*.css` (W01, W05 and the page waves).

- Add `--bk-font-mono` (system stack, §4.1). Replace `'DM Mono'` in `.bk-chat-msg code`; do not load DM Mono.
- Promote the page classes to the `.bk-*` names given in §7.26–§7.56 (prototype prefixes `tx-`, `sbx-`, `as-`, `bk-ins-`, `bk-sh-`). Settings' numbered help list (prototype `.bk-steps`) becomes `.bk-ol`; `.bk-steps` is the step list (§7.46).
- Info callout icon: `--bk-info` (the settings prototype uses `--bk-positive`).
- Day header net amount in `--bk-text-secondary` (the transactions prototype uses muted, which fails contrast on `--bk-panel-alt`).
- One loading-ring class (prototype `.as-spin` and `.bk-spin`) with the reduced-motion rule.
- Add the disabled button state and the destructive text button (§7.7).

### 13.10 Prototype updates still needed

**Status: closed.** The prototypes were aligned with the spec before implementation; the built app is the reference from here on. The list below is kept as history.

The prototypes are being edited in parallel; check them against the spec on these points (some may already be done):

- Insights, Sandbox and dashboard: every average, including average monthly spending for the safety net and months of cover, over complete months only (Jun to Oct 2026 in the demo), span text as in §5.5. The Sandbox prototype's safety note still says "3.016,66 € a month, Jun to Nov 2026", which averages in November.
- Assistant: Stop button while answering; prose amounts unsigned and uncoloured; "How I got this" never opens automatically; error banner as a tinted callout.
- Sync history: error detail rows as tinted callouts (prototype: `--bk-panel-alt` box).
- Transactions: day header net in `--bk-text-secondary`; account on line 2 of phone rows when more than one account has bookings.
