# Direction B: Vivid

## The idea

Direction B treats the dashboard as a consumer fintech product, not an enterprise admin panel. Energy comes from confident, saturated colour tied to meaning (income, spending, saved, categories), big friendly numerals in a geometric display face, and inline data graphics woven into every stat card, so the page feels alive with the user's own numbers. The signature money-flow ribbon turns monthly income into a visual story the user can read at a glance, while a closed token system (one background per card, one radius scale, one type scale, 4 px spacing grid) keeps everything from drifting back into chaos.

## Palette

### Dark theme (default)

| Token             | Hex       | Role                                     |
|-------------------|-----------|-------------------------------------------|
| bg-page           | #0C0E16   | Page background                           |
| bg-card           | #161822   | Card/tile background                      |
| bg-card-alt       | #1E2030   | Subtle card variant, bar tracks           |
| fg-1              | #EDEFF5   | Primary text                              |
| fg-2              | #8891A5   | Secondary text, labels                    |
| fg-3              | #565E75   | Tertiary text, chart labels               |
| border-card       | rgba(255,255,255,0.07) | Card borders                   |
| brand-500         | #7C5CFC   | Brand violet (from logo)                  |
| brand-400         | #9B85FD   | Lighter brand, net/saved values           |
| clr-income        | #34D399   | Income, positive direction                |
| clr-expense       | #F87171   | Expense, negative direction               |
| cat-rent          | #F59E0B   | Category: Rent (amber)                    |
| cat-groceries     | #22D3EE   | Category: Groceries (cyan)                |
| cat-bills         | #A78BFA   | Category: Bills (lavender)                |
| cat-shopping      | #F472B6   | Category: Shopping (pink)                 |
| cat-other         | #94A3B8   | Category: Other (slate)                   |
| cat-transport     | #2DD4BF   | Category: Transport (teal)                |
| cat-dining        | #FB923C   | Category: Dining (orange)                 |
| cat-entertainment | #60A5FA   | Category: Entertainment (blue)            |
| cat-health        | #C084FC   | Category: Health (purple)                 |

### Light theme

| Token             | Hex       | Notes                                     |
|-------------------|-----------|-------------------------------------------|
| bg-page           | #F2F3F7   |                                           |
| bg-card           | #FFFFFF   |                                           |
| fg-1              | #0C0E16   |                                           |
| fg-2              | #565E75   |                                           |
| fg-3              | #8891A5   |                                           |
| brand-500         | #6344E0   | Darker for contrast on white              |
| clr-income        | #047857   | Darkened for 4.5:1 on white               |
| clr-expense       | #DC2626   |                                           |
| cat-rent          | #D97706   | All categories darkened one stop           |
| cat-groceries     | #0891B2   |                                           |
| cat-bills         | #7C3AED   |                                           |
| cat-shopping      | #DB2777   |                                           |
| cat-other         | #64748B   |                                           |
| cat-transport     | #0D9488   |                                           |
| cat-dining        | #EA580C   |                                           |
| cat-entertainment | #2563EB   |                                           |
| cat-health        | #9333EA   |                                           |

## Typefaces

| Family   | Source       | Role                                           |
|----------|-------------|-------------------------------------------------|
| Sora     | Google Fonts | Display, headings, stat values. Geometric with distinctive character, wide apertures, excellent for large numerals. Weights 400-700. |
| DM Sans  | Google Fonts | Body text, labels, chart text, change indicators. Clean geometric with strong tabular-nums support via OpenType. Weights 400-600. |

Both are set via `font-variant-numeric: tabular-nums` on all monetary displays.

## Token scales

**Type scale** (px, based on 4 px grid):
- Display (total balance): 44 / Sora 700
- Stat value large: 26 / Sora 600
- Section heading: 15 / Sora 600
- Body: 14 / DM Sans 400
- Label: 13 / DM Sans 500
- Caption: 12 / DM Sans 400
- Chart text: 11 / DM Sans 400

**Radius**: sm 8 (buttons, inputs) / md 16 (cards) / lg 24 (hero sections)

**Spacing** (4 px grid): 4, 8, 12, 16, 20, 24, 32

**Elevation**:
- Dark: 1 px border rgba(255,255,255,0.07), no shadow
- Light: 1 px border rgba(0,0,0,0.08) + shadow 0 1px 3px rgba(0,0,0,0.05)

**Grid**: 3-column CSS grid, 16 px gap, max-width 1120 px content area, 220 px sidebar

## Signature element: Money-flow ribbon

A Sankey-style diagram showing the month's income on the left flowing into spending categories and "Saved" on the right. Each ribbon uses a gradient that fades from near-transparent at the source to the category's colour at the destination. The "Saved" band sits at the bottom in brand violet, visually rewarding the user for the money they kept. Labels show category name and amount on the right; the savings rate percentage appears below the saved amount.

This element is unique to this product, immediately communicates the monthly story, and uses data the app already has (income total, spending by category, net savings). It scales naturally to months with more or fewer categories.

## Motion plan (for the real app, not the static mockup)

All motion is data-driven or user-triggered. No ambient loops, no decorative parallax.

| Trigger           | Element                     | Animation                              | Duration  |
|-------------------|-----------------------------|----------------------------------------|-----------|
| Page load / data  | Stat values                 | Count up from 0 to value               | 600 ms    |
| Page load / data  | Sparklines                  | Draw left to right                     | 500 ms, staggered 100 ms per card |
| Page load / data  | Sankey ribbons              | Fade in left to right, staggered       | 800 ms total |
| Page load / data  | Donut segments              | Sweep from 0 to full arc               | 600 ms    |
| Page load / data  | Category bars               | Width from 0 to target                 | 400 ms, staggered 50 ms |
| Page load / data  | Balance history line         | Draw left to right                     | 700 ms    |
| Page load / data  | Income/expense bars          | Rise from baseline                     | 400 ms, staggered 60 ms |
| Hover on card     | Card                        | Subtle lift, border brightens          | 150 ms    |
| Hover on chart    | Tooltip with exact value     | Fade in                               | 100 ms    |
| Month change      | All data elements           | Cross-fade old to new                  | 300 ms    |
| Theme switch      | All colours                 | Transition                             | 250 ms    |

Easing: `cubic-bezier(0.16, 1, 0.3, 1)` for entrances (fast out, slow in), `ease` for hovers.

## Extending to other pages

**Transactions table page**: Same sidebar, same header with period picker and account filter. The table uses the card surface (bg-card) with 1 px row dividers (border-card). Category icons appear as small coloured dots beside each row's category name, using the same fixed category colours. Amount column is right-aligned with tabular-nums, income in green, expenses in red. Selected/hovered row gets bg-hover. Search and filter controls use the same button/input styling (r-sm radius, border-card border).

**Empty states**: Centred in the content area, using a large (64 px) muted icon in fg-3, a heading in Sora 600 at 18 px, and body text in DM Sans at 14 px in fg-2. A single call-to-action button uses the brand-500 background with white text and r-sm radius. No illustrations or decorative graphics; the empty state is calm and functional, letting the coloured data elements be the reward for filling the app.
