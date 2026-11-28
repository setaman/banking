# Direction C -- Luminous (v2)

## The idea

BanKing's mark is a glowing glass letter on deep midnight blue; Direction C grows that idea into a full interface. A dark ambient field with strong violet and cyan blooms sits behind a single consistent glass material, and the data itself is the brightest thing on screen: chart lines, area fills, sparklines and rings carry the brand gradient at controlled luminance, like a precision instrument at night. The hero is not a number in a box but the balance curve itself spanning the full page width at 340px tall with a glowing gradient line, luminous area fill, and direct-labelled account lines, so the first thing you read is the shape of your money.

## Palette

### Dark theme (default)
| Token             | Hex        | Role                                   |
|-------------------|------------|----------------------------------------|
| field-base        | `#060a14`  | Deep midnight background               |
| field-violet      | `#2a1858`  | Ambient radial, upper-left (strong)    |
| field-cyan        | `#0e2848`  | Ambient radial, lower-right (strong)   |
| brand-violet      | `#8b5cf6`  | Gradient start (data marks only)       |
| brand-indigo      | `#6366f1`  | Gradient midpoint                      |
| brand-blue        | `#3b82f6`  | Gradient midpoint                      |
| brand-cyan        | `#22d3ee`  | Gradient end (data marks only)         |
| text-primary      | `#e4e6ee`  | Headings, values                       |
| text-secondary    | `#8b90a3`  | Body, labels                           |
| text-tertiary     | `#7f849a`  | Captions, minor labels (passes 4.5:1)  |
| positive          | `#34d399`  | Income, good changes                   |
| negative          | `#f87171`  | Bad changes only (not expense amounts) |
| bar-neutral       | `rgba(255,255,255,0.15)` | Expense bars in charts      |
| cat-1 through 8   | see CSS    | Fixed harmonised category palette      |

### Light theme
| Token             | Hex        | Role                                   |
|-------------------|------------|----------------------------------------|
| field-base        | `#eef0f6`  | Pale tinted background                 |
| field-violet      | `#ddd4f0`  | Ambient radial, upper-left             |
| field-cyan        | `#d0e8f4`  | Ambient radial, lower-right            |
| glass-bg          | `rgba(255,255,255,0.6)` | Frosted glass over pale field |
| text-primary      | `#1a1d2e`  | Headings, values                       |
| text-secondary    | `#4a4f62`  | Body, labels                           |
| text-tertiary     | `#6b7084`  | Captions (passes 4.5:1 on light field) |
| positive          | `#059669`  | Income, good changes                   |
| negative          | `#dc2626`  | Bad changes only                       |

## Glass material (single definition)

```
background:  rgba(255, 255, 255, 0.05)        -- dark
             rgba(255, 255, 255, 0.6)          -- light
backdrop-filter: blur(24px)
border:      1px solid rgba(255,255,255,0.09)  -- dark
             1px solid rgba(0,0,0,0.07)        -- light
highlight:   inset 0 1px 0 0 rgba(255,255,255,0.08) -- dark
             inset 0 1px 0 0 rgba(255,255,255,0.8)  -- light
shadow:      0 8px 32px rgba(0,0,0,0.4)        -- dark
             0 8px 32px rgba(0,0,0,0.06)       -- light
radius:      var(--r-md) = 12px for cards, var(--r-lg) = 16px for the hero
```

Used identically on every surface. No per-card tints or variations.

## Typefaces

- **DM Sans** (Google Fonts) -- body text, all numbers. Tabular and lining figures. Weights 400-700.
- **Outfit** (Google Fonts) -- headings, section titles, logo text. Weights 400-700.

## Token scales

### Spacing (4px grid)
`--sp-1` 4px through `--sp-16` 64px.

### Radius
`--r-sm` 6px, `--r-md` 12px, `--r-lg` 16px, `--r-xl` 20px, `--r-pill` 9999px.

### Type scale
`--fs-xs` 11px, `--fs-sm` 13px, `--fs-md` 14px, `--fs-lg` 16px, `--fs-xl` 20px, `--fs-2xl` 28px, `--fs-3xl` 40px, `--fs-hero` 56px.

## Signature element

The **hero balance curve**: the total balance figure at 56px and six-month history chart are fused into a single hero panel. The chart is 340px tall with a tightened y-axis (0-25k) so the curve has real shape. Three lines are labelled directly at their right end (name + value, no legend row): the Total in a 3px gradient stroke with a Gaussian blur glow (stdDeviation 12) and a gradient area fill from 35% opacity to transparent; Girokonto as a solid secondary-color line; Tagesgeldkonto as a dashed tertiary line. An end-point marker in cyan sits on the final Total value.

## Money semantics

- Expense amounts use normal text color with a minus sign, never red.
- Red appears only on a change that is bad: the Expenses delta "+89,0 %" gets an UP arrow in red because rising expenses are bad.
- The Expense-to-income ratio delta "-94,7 %" gets a DOWN arrow in green because a falling ratio is good.
- Direction arrows match the sign of the change, and colour indicates whether the direction is good or bad.

## Motion intent (for the real app)

All motion is triggered by data load or direct user action. No ambient animation.

- **Page load**: cards stagger-fade-in from `opacity: 0; translateY(8px)` to resting position. Duration 300ms, ease-out, 50ms stagger. Hero chart line draws left to right over 600ms with `stroke-dashoffset`.
- **Period change**: metric values crossfade 200ms. Chart data morphs 400ms ease-in-out.
- **Hover on chart**: tooltip at 150ms. Hovered bar/point gets a subtle glow.
- **Sidebar nav**: indicator slides 200ms ease-out.
- **Selected month (Nov)**: soft luminous column behind the bars, demonstrating "glow means selected."

No pulsing, no floating, no looping.

## Extending to other pages

### Transaction table page
Glass card as table container. Same `--divider` borders, semantic colors on amounts, `--cat-*` palette on category tags. The ambient field continues unchanged.

### Empty states
Inside a standard glass card. Illustration SVG in the brand gradient stroke. CTA button with solid gradient fill and white text.
