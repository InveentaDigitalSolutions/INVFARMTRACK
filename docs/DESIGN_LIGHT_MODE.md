# Broton Verde — light mode colour CI

The corporate identity as the app actually implements it. Every value is copied
from the `@theme` block in [`src/index.css`](../src/index.css); every contrast
ratio is computed, not estimated.

This describes **light mode**, which is the default and the one the nursery
works in. Dark mode is a separate set of relationships — not this palette
dimmed — and is documented when it has had a proper review.

---

## The idea in one line

**Navy carries the structure, lime marks what is live, sand holds everything
up, and colour that means something is kept separate from colour that decorates.**

---

## 1. Brand colours

### Navy — structure and text

The chassis of the app: the sidebar, page-header marks, hero tiles and every
level of type.

| Token | Hex | Where it is used |
|---|---|---|
| `navy-50` | `#f0f3f7` | Text on dark surfaces |
| `navy-100` | `#d8dfe8` | Sidebar item text |
| `navy-200` | `#b0becf` | Secondary text on dark |
| `navy-300` | `#7e92ab` | Sidebar section labels; faint numerals |
| `navy-400` | `#566d8a` | Muted body text, tile context lines |
| `navy-500` | `#3a506b` | Secondary body text |
| `navy-600` | `#2c3e55` | Emphasis within secondary text |
| `navy-700` | `#1f2f42` | Rings and borders on dark |
| `navy-800` | `#1b2838` | **Primary surface** — sidebar, hero tiles, icon marks |
| `navy-900` | `#151f2d` | **Primary text**; dark page ground |
| `navy-950` | `#0e1520` | Scrims and overlays |

### Lime — the accent

The brand's one bright note. **Lime marks state; it never decorates.**

| Token | Hex | Where it is used |
|---|---|---|
| `lime-50` | `#f8fce8` | — |
| `lime-100` | `#eef7c4` | Empty-state marks, quiet accent fills |
| `lime-200` | `#ddef8e` | — |
| `lime-300` | `#c8e35a` | Accent on dark surfaces (dark mode) |
| `lime-400` | `#c4d93e` | **The accent.** Active nav rail, active tab underline, focus rings, hero sparkline endpoint, the rule under a page title |
| `lime-500` | `#a3b835` | Hover on accent |
| `lime-600` | `#7f9228` | — |
| `lime-700` | `#5f6e20` | **Accent as text on a light ground** — see the warning below |
| `lime-800` | `#4a561e` | — |
| `lime-900` | `#3d481e` | — |

### Green — the crop

Distinct from lime, and used for growing things and for "good".

| Token | Hex | Where it is used |
|---|---|---|
| `green-50` | `#f0f7f1` | Positive tile and chip backgrounds |
| `green-100` | `#dceedf` | Positive rings |
| `green-200`–`green-400` | `#b8ddb9` · `#88c48a` · `#5aaa5d` | Crop and bed states |
| `green-500` | `#3d8b40` | — |
| `green-600` | `#2d6e30` | **Positive text** |
| `green-700` | `#245728` | Text on lime/green fills, action links |
| `green-800`–`green-950` | `#1e4622` · `#1a3a1d` · `#0d1f10` | Deep accents |

### Sand — the ground

Warm, low-chroma neutrals. The page ground is sand, not white; **white is
reserved for cards**, so a card reads as lifted without needing a shadow.

| Token | Hex | Where it is used |
|---|---|---|
| `sand-50` | `#fafaf8` | **Page background** (`--color-surface`) |
| `sand-100` | `#f4f3f0` | Alternate surface, table headers, quiet fills |
| `sand-200` | `#eae8e3` | **Default border** (`--color-border`) |
| `sand-300` | `#d6d3cc` | Stronger dividers |
| — | `#ffffff` | **Card surface** (`--color-surface-card`) |

---

## 2. Semantic colours

Separate from the brand accent, and **the only colours allowed to carry
meaning**. A card is neutral unless the figure itself is a warning; colouring
tiles for variety makes none of them mean anything.

| Meaning | Text | Fill | Ring |
|---|---|---|---|
| Positive | `green-600` `#2d6e30` | `green-50` `#f0f7f1` | `green-100` `#dceedf` |
| Warning | `amber-600` `#d97706` | `amber-50` `#fffbeb` | `amber-100` `#fef3c7` |
| Critical | `red-600` `#dc2626` | `red-50` `#fef2f2` | `red-100` `#fde8e8` |
| Neutral | `navy-400` `#566d8a` | `sand-100` `#f4f3f0` | `sand-200` `#eae8e3` |

`blue-50/100/500/600` (`#eff6ff` · `#dbeafe` · `#3b82f6` · `#2563eb`) exist for
informational states and chart marks. Blue is **not** a brand colour and should
not be reached for as decoration.

---

## 3. Semantic tokens

Style through these, not through raw brand steps — it is what lets dark mode
redefine one layer instead of every component.

```css
--color-primary:        var(--color-navy-800);   /* #1b2838 */
--color-accent:         var(--color-lime-400);   /* #c4d93e */
--color-surface:        var(--color-sand-50);    /* #fafaf8 */
--color-surface-alt:    var(--color-sand-100);   /* #f4f3f0 */
--color-surface-card:   #ffffff;
--color-text-primary:   var(--color-navy-900);   /* #151f2d */
--color-text-secondary: var(--color-navy-500);   /* #3a506b */
--color-text-muted:     var(--color-navy-400);   /* #566d8a */
--color-border:         var(--color-sand-200);   /* #eae8e3 */
```

---

## 4. Typography

Two faces, each with one job. Both are bundled as data URIs — the Power Apps
player enforces `style-src 'self'`, so a Google Fonts link is blocked outright
and the app would silently fall back to system faces.

| Role | Face | Used for |
|---|---|---|
| Body & data | **Inter** (400/500/600/700) | Everything, including **every figure** |
| Display | **Playfair Display** | Page titles and the insight headline. Nothing else. |

**One face for figures: Inter with `tabular-nums`.** Playfair is a display face,
and a number that changes on every refresh is not display copy. Monospace is for
**identifiers** — box ids, barcodes, invoice and CAI numbers, bed names, account
numbers — never for quantities.

---

## 5. Measured contrast

Computed against the actual token values, WCAG 2.1. **AA** needs 4.5:1 for body
text and 3:1 for large text and UI.

| Foreground | Background | Ratio | Verdict |
|---|---|---|---|
| `navy-900` `#151f2d` | white | **16.59** | Passes comfortably |
| `navy-900` `#151f2d` | `sand-50` | **15.88** | Passes comfortably |
| white | `navy-800` `#1b2838` | **14.92** | Passes comfortably |
| `lime-400` `#c4d93e` | `navy-800` `#1b2838` | **9.48** | Passes — the accent's proper home |
| `navy-500` `#3a506b` | `sand-50` | **7.91** | Passes |
| `green-700` `#245728` | `lime-100` `#eef7c4` | **7.59** | Passes |
| `green-600` `#2d6e30` | `green-50` | **5.70** | Passes |
| `lime-700` `#5f6e20` | `sand-50` | **5.38** | Passes — use this, not `lime-400`, for accent text |
| `navy-400` `#566d8a` | white | **5.32** | Passes |
| `navy-400` `#566d8a` | `sand-50` | **5.09** | Passes |
| `red-600` `#dc2626` | `red-50` | **4.41** | ⚠ Just under AA for body text |
| `amber-600` `#d97706` | `amber-50` | **3.07** | ⚠ Large text and UI only |
| `navy-300` `#7e92ab` | `sand-50` | **3.05** | ⚠ Large text and UI only |
| **`lime-400` `#c4d93e`** | **`sand-50` `#fafaf8`** | **1.51** | ❌ **Never as text or an icon on a light ground** |

### What follows from that

- **`lime-400` is a mark, not a pigment for text.** At 1.51:1 on the page ground
  it is effectively invisible as type. It belongs on navy (9.48) or as a shape —
  a 2 px underline, a rail, a focus ring, a sparkline endpoint. For accent text
  on light, use `lime-700` or `green-700`.
- **`navy-300` and the semantic chip colours are borderline.** Fine for a chip,
  a count or an icon; not for a sentence somebody has to read.
- The three deep pairings — navy on sand, white on navy, lime on navy — are the
  ones carrying the app, and all three are comfortable.

---

## 6. Rules

1. **Lime marks state, never decoration.** Active nav item, active tab
   underline, focus ring, hero sparkline endpoint, progress. If it is not
   saying *here* or *live*, it should not be lime.
2. **Semantic colour is a separate system.** Green, amber and red mean
   something. Never colour a card for variety — reach for `tone`, which is the
   only sanctioned route to them.
3. **Sand is the ground, white is a card.** Do not paint a page white; the
   contrast between `sand-50` and `#ffffff` is what makes a card read as lifted.
4. **Border, fill, radius and shadow each say "separate object".** Spend them by
   role across the three card tiers — `raised` (one per page), `plain` (the
   default), `quiet` (grouped rows: a hairline, no box).
5. **The theme is the app's choice, not the machine's.** `dark:` follows the
   `.dark` class via `@custom-variant`, never `prefers-color-scheme`.
   `npm run check-theme` enforces it in the deploy chain.

---

## 7. Known deviation

`stateColors` in [`src/services/shadehouseLayout.ts`](../src/services/shadehouseLayout.ts)
paints the shadehouse — the app's signature visual, on both the Dashboard and
the 3D view — in **stock Tailwind defaults that are not in this palette**:

| State | Current | Note |
|---|---|---|
| Empty | `#d1d5db` | Tailwind `gray-300`; the app's neutrals are sand |
| Planted | `#86efac` | Tailwind `green-300`, not brand `green-300` `#88c48a` |
| Growing | `#2dd4bf` | **Teal — a hue that appears nowhere else in the app** |
| Harvest ready | `#fbbf24` | Tailwind `amber-400`, not brand `amber-500` |
| Issue / pest | `#fca5a5` | Tailwind `red-300`, not brand `red-500` |

These are a legible sequence and they work, but they are outside the CI. Bringing
them onto brand — greens from the green ramp, warning from amber, issue from red,
empty from sand — would make the shadehouse look like the rest of the app. It is
a deliberate open item, not an oversight to fix silently: the state ramp has to
stay distinguishable at a 9 px bed swatch, and that constraint drove the original
choices.

---

*Values verified against `src/index.css` on 2026-09-03.*
