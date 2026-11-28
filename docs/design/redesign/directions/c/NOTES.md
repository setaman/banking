# Direction C -- Luminous

## The idea

BanKing's mark is a glowing glass letter on deep midnight blue; Direction C grows that idea up into a full interface. A dark ambient field drawn from the brand's violet-to-cyan spectrum sits behind a single, consistent glass material, and the data itself is the brightest thing on screen: chart lines, area fills and bars carry the brand gradient at controlled luminance, like a precision instrument at night. The hero is not a number in a box but the balance curve itself, spanning the full width of the page top with a glowing gradient line and a luminous area fill beneath it, so the first thing you read is the shape of your money.

## Palette

### Dark theme (default)
| Token             | Hex        | Role                                   |
|-------------------|------------|----------------------------------------|
| field-base        | `#070b16`  | Deep midnight background               |
| field-violet      | `#1e1040`  | Ambient radial, upper-left             |
| field-cyan        | `#0c2038`  | Ambient radial, lower-right            |
| brand-violet      | `#8b5cf6`  | Gradient start (data marks only)       |
| brand-indigo      | `#6366f1`  | Gradient midpoint                      |
| brand-blue        | `#3b82f6`  | Gradient midpoint                      |
| brand-cyan        | `#22d3ee`  | Gradient end (data marks only)         |
| text-primary      | `#e4e6ee`  | Headings, values                       |
| text-secondary    | `#8b90a3`  | Body, labels                           |
| text-tertiary     | `#585d70`  | Captions, minor labels                 |
| positive          | `#34d399`  | Income, good changes                   |
| negative          | `#f87171`  | Expenses, bad changes                  |
| warning           | `#fbbf24`  | Alerts                                 |
| cat-1 through 8   | see CSS    | Fixed harmonised category palette      |

### Light theme
| Token             | Hex        | Role                                   |
|-------------------|------------|----------------------------------------|
| field-base        | `#f0f2f8`  | Pale tinted background                 |
| field-violet      | `#e8e0f6`  | Ambient radial, upper-left             |
| field-cyan        | `#ddeef6`  | Ambient radial, lower-right            |
| glass-bg          | `rgba(255,255,255,0.65)` | Frosted glass over pale field |
| text-primary      | `#1a1d2e`  | Headings, values                       |
| text-secondary    | `#5a5f72`  | Body, labels                           |
| positive          | `#059669`  | Income, good changes (deeper for contrast) |
| negative          | `#dc2626`  | Expenses, bad changes                  |

## Glass material (single definition)

```
background:  rgba(255, 255, 255, 0.045)       -- dark
             rgba(255, 255, 255, 0.65)         -- light
backdrop-filter: blur(24px)
border:      1px solid rgba(255,255,255,0.09)  -- dark
             1px solid rgba(0,0,0,0.06)        -- light
highlight:   inset 0 1px 0 0 rgba(255,255,255,0.07) -- dark
             inset 0 1px 0 0 rgba(255,255,255,0.8)  -- light
shadow:      0 8px 32px rgba(0,0,0,0.35)       -- dark
             0 8px 32px rgba(0,0,0,0.06)       -- light
radius:      var(--r-md) = 12px for cards, var(--r-lg) = 16px for the hero
```

Used identically on every surface: hero, metric tiles, averages block, chart cards, pills, sync button, toggles. No per-card tints or variations.

## Typefaces

- **DM Sans** (Google Fonts) -- body text, metric values, all numbers. Geometric sans with excellent tabular and lining figures. Warm but precise; avoids the sterile feel of Inter or Roboto while giving money numbers the alignment they need. Weights 400, 500, 600, 700.
- **Outfit** (Google Fonts) -- headings, section titles, logo text. Modern variable geometric sans with a distinctive rounded personality that matches the glass B mark. Weights 400, 500, 600, 700.

Roles: Outfit for `h1`, `h2`, card titles, sidebar logo. DM Sans for everything else including all numeric values (`font-variant-numeric: tabular-nums lining-nums`).

## Token scales

### Spacing (4px grid)
`--sp-1` 4px, `--sp-2` 8px, `--sp-3` 12px, `--sp-4` 16px, `--sp-5` 20px, `--sp-6` 24px, `--sp-7` 28px, `--sp-8` 32px, `--sp-10` 40px, `--sp-12` 48px, `--sp-16` 64px.

### Radius
`--r-sm` 6px (pills, nav items, bar corners), `--r-md` 12px (cards, metric tiles), `--r-lg` 16px (hero), `--r-xl` 20px (reserved for modals), `--r-pill` 9999px (toggles, badges).

### Type scale
`--fs-xs` 11px, `--fs-sm` 13px, `--fs-md` 14px, `--fs-lg` 16px, `--fs-xl` 20px, `--fs-2xl` 28px, `--fs-3xl` 40px.

## Signature element

The **hero balance curve**: the total balance figure and its six-month history chart are fused into a single hero panel spanning the full page width. The chart line uses the brand gradient stroke (violet to cyan) with a Gaussian blur glow layer beneath it, and a gradient area fill that fades from 35% opacity at the data line to transparent at the baseline. The total balance value is set directly above the chart at 40px/700, making the data itself the top of the page. This replaces the typical "number in a box + separate chart card" layout with something that reads as a single illuminated instrument. The end dot on the total balance line marks the current value in cyan.

What makes it novel: the balance value and its history are one integrated element, not two. The eye travels from the number to the shape of its trajectory in one glance. The gradient glow on the data line is the only glow on the page, reinforcing that glow = data, not decoration.

## Motion intent (for the real app)

All motion is triggered by data load or direct user action. No ambient animation.

- **Page load**: cards stagger-fade-in from `opacity: 0; translateY(8px)` to resting position. Duration 300ms, ease-out, 50ms stagger between cards. The hero chart line draws itself left to right over 600ms with `stroke-dashoffset` animation after the hero card has faded in.
- **Period change** (month navigation): metric values crossfade with a 200ms transition. Chart data morphs (line points interpolate, bars scale) over 400ms with ease-in-out.
- **Hover on chart element**: tooltip appears at 150ms with `opacity` and `translateY(4px)` transition. The hovered bar or line point gets a subtle glow (the same filter used on the hero line).
- **Sidebar nav**: active indicator slides between items over 200ms with ease-out.
- **Toggle switches**: dot slides 150ms ease-out.

No pulsing, no floating, no looping animations.

## Extending to other pages

### Transaction table page
The glass card becomes the table container. Table rows use the same `--divider` color for borders. The header row uses `--text-tertiary` for column labels. Amount cells use semantic colors (`--positive`, `--negative`) with tabular-nums. Category tags use the same fixed `--cat-*` palette as the spending chart. The page title and filter bar use the same `c-topbar` and `c-pill` components. The ambient field continues unchanged.

### Empty states
An empty state sits inside the standard glass card. The illustration is a single SVG using the brand gradient (violet-to-cyan) as its stroke, keeping it on-brand without introducing new visual elements. The message text uses `--text-secondary` at `--fs-md`. A call-to-action button uses a solid fill from the brand gradient and white text. The glass card and ambient field ensure visual continuity even with no data.
