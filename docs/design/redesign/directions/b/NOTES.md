# Direction B: Vivid

## The idea

Direction B treats the dashboard as a consumer fintech product, not an enterprise admin panel. The violet hero banner puts the total balance front and centre at 56 px with a six-month sparkline filling the right half of the tile, so the first thing the eye hits is both a number and a shape. Energy comes from confident saturated colour tied to meaning -- income green, expense coral, brand violet for savings, seven fixed category hues checked for adjacency in the donut -- and from inline data graphics woven into every stat card and every average cell. The money-flow Sankey ribbon turns the monthly story into a single picture the user reads at a glance, while a closed token system (one neutral background per card, one radius scale, one type scale, 4 px spacing grid) keeps everything from drifting back into chaos.

## Palette

### Dark theme (default)

| Token           | Hex       | Role                                     |
|-----------------|-----------|-------------------------------------------|
| bg-page         | #0C0E16   | Page background                           |
| bg-card         | #161822   | Card background                           |
| fg-1            | #EDEFF5   | Primary text                              |
| fg-2            | #8891A5   | Secondary text, labels                    |
| fg-3            | #565E75   | Tertiary text, chart labels               |
| brand-500       | #7C5CFC   | Brand violet (hero, active nav, saved)    |
| brand-400       | #9B85FD   | Lighter brand, net/saved values           |
| clr-income      | #34D399   | Income series in charts                   |
| clr-expense     | #F87171   | Expense series in charts, bad change      |
| cat-rent        | #EF4444   | Red                                       |
| cat-groceries   | #06B6D4   | Cyan                                      |
| cat-bills       | #FBBF24   | Amber                                     |
| cat-shopping    | #EC4899   | Pink                                      |
| cat-other       | #78716C   | Warm grey                                 |
| cat-transport   | #22C55E   | Green                                     |
| cat-dining      | #8B5CF6   | Violet                                    |
| cat-tages       | #38BDF8   | Sky blue (Tagesgeldkonto line)            |

### Light theme

| Token           | Hex       | Notes                                     |
|-----------------|-----------|-------------------------------------------|
| bg-page         | #F2F3F7   |                                           |
| bg-card         | #FFFFFF   |                                           |
| fg-1            | #0C0E16   |                                           |
| brand-500       | #6344E0   | Darker for contrast                       |
| clr-income      | #047857   | Darkened for 4.5:1 on white               |
| clr-expense     | #DC2626   |                                           |
| cat-rent        | #DC2626   | Each darkened one stop                    |
| cat-groceries   | #0891B2   |                                           |
| cat-bills       | #D97706   |                                           |
| cat-shopping    | #BE185D   |                                           |
| cat-other       | #57534E   |                                           |
| cat-transport   | #16A34A   |                                           |
| cat-dining      | #7C3AED   |                                           |

## Typefaces

| Family   | Role                                                                |
|----------|---------------------------------------------------------------------|
| Sora     | Display, headings, stat values. Geometric with distinctive character. 400-700. |
| DM Sans  | Body, labels, chart text. Clean geometric with strong tabular-nums. 400-600. |

## Token scales

**Type**: Display 56 px / Stat value 28 px / Heading 14 px / Body 14 px / Label 12 px / Chart 11 px
**Radius**: sm 8 / md 16 / lg 24
**Spacing**: 4 px grid (4, 8, 12, 16, 20, 24, 32)
**Elevation**: Dark: 1 px border rgba(255,255,255,0.07). Light: same border + shadow 0 1px 3px.
**Grid**: 12-column CSS grid, 16 px gap, 1120 px max content; stats row uses flex (5 equal).

## Signature element: Money-flow ribbon

Sankey showing income on the left (green bar) flowing through gradient ribbons into 7 spending categories and "Saved" on the right. Ribbons run from 35 % opacity at the source to 85 % at the destination. The saved band sits at the bottom in brand violet with its percentage. Labels sit in two aligned columns (name, amount). Both the ribbon and the donut/legend use the same 7-category breakdown with Other at 300,29 (including Entertainment and Health).

## Motion plan

| Trigger          | Element                    | Animation                         | Duration |
|------------------|----------------------------|------------------------------------|----------|
| Data load        | Hero balance               | Count up 0 to value               | 600 ms   |
| Data load        | Sparklines                 | Draw left to right, staggered     | 500 ms   |
| Data load        | Sankey ribbons             | Fade in left to right, staggered  | 800 ms   |
| Data load        | Donut segments             | Sweep from 0                      | 600 ms   |
| Data load        | Average bars               | Rise from baseline                | 400 ms   |
| Hover on card    | Card                       | Subtle lift, border brightens     | 150 ms   |
| Month change     | All data                   | Cross-fade                        | 300 ms   |
| Theme switch     | Colours                    | Transition                        | 250 ms   |

Easing: `cubic-bezier(0.16, 1, 0.3, 1)`.

## Extending

**Tables**: Same card surface, 1 px row dividers. Category dots beside names. Amounts right-aligned with tabular-nums. Income green, expenses normal text with minus sign.

**Empty states**: Centred layout, 64 px muted icon, Sora 600 heading, DM Sans body, single brand CTA button. No decorative graphics.

## Money semantics rule

Expense amounts use normal text colour with a minus sign, never red. Coral belongs to the spending series in graphics (sparklines, bars, Sankey ribbons). Negative red is only for a change-vs-last-month indicator that represents a bad direction.
