---
type: Proposal
title: Color regions
description: >
  Colored grounds for Glaze: a region stands on the page, on its brand's tint or on its
  brand's solid color, with ink pairs generated per brand and mode under a contrast proof,
  page values kept in palette groups so popups and nested cards return to the page, and any
  color turned into a brand. For blocks and marketing pages that need more color freedom
  than FF's app-level theme.
when: >
  Before changing Glaze's color tokens, gray or brand bundles, or building a colored block,
  tile or marketing section.
status: accepted v2 (2026-12-08); steps 1–4 and 6 implemented with the settled rule below; step 5 (site) open
---

# Color regions

## Problem

Glaze's color model is FF's app model with Radix scales underneath ([theming](theming.md)):
one neutral ladder and one brand per region, and the roles assume the region stands on a
neutral page. That is enough for an application. Blocks and marketing pages need more:

- **A colored ground.** A section on the brand's tint, a card on the brand's solid color. On a
  solid ground the neutral roles fail: muted text stays gray, the accent disappears into the
  ground, a Switch track is the ground's own color. The site's `/sink` `signal` tone needed a
  hand-written theme (`site/src/sink/on-solid.stylex.ts`).
- **Any color.** Brands are the 25 Radix accents; an arbitrary brand color means pasting
  2 × 25 values from the Radix custom tool by hand.

Three defects sit under these (confirmed in review):

1. **A fixed step is not a readable ground.** White on step 9 is 2.97:1 on orange and 3.26:1
   on blue; step 11 text on step 3 falls to 3.99:1 (orange, light); step 8 as a focus ring on
   step 3 is 1.97:1. Readability depends on the brand and the mode, so a ground cannot be a
   fixed mapping onto steps.
2. **Layering roles on one element has no winner.** Two themes of one var group on one
   element resolve by stylesheet order ([theming](theming.md#theming-contract)). The sink's
   on-solid theme sits on the same element as the gray bundle and works by CSS order.
3. **Nothing can return to the page.** A popup (Select, Menu, Dialog) opened in a colored
   region renders in place and reads the region's `colors` and `brand`. On a solid ground it
   would get white ink on an opaque white popup. Page values are not kept anywhere a popup
   could read them back.

## Model

### 1. Ink pairs, generated with a contrast proof

The scale generator (`scripts/generate-scales.mjs`, and `palette()` below) writes, per brand
and mode, **ground pairs** into `brandScale` beside the 12 steps:

| Var            | Choice                                                    | Proof                      |
| -------------- | --------------------------------------------------------- | -------------------------- |
| `solid`        | the lightest of steps 9–11 that carries an ink at ≥ 4.5:1 | measured                   |
| `onSolid`      | that ink: white, step 12 or step 1                        | ≥ 4.5:1 on `solid`         |
| `onSolidMuted` | `onSolid` mixed toward `solid` as far as 4.5:1 allows     | ≥ 4.5:1                    |
| `tint`         | step 3                                                    | —                          |
| `onTint`       | step 12                                                   | ≥ 7:1 (measured min 9.8)   |
| `onTintMuted`  | step 11, mixed toward 12 until 4.5:1 on step 3 and step 4 | ≥ 4.5:1                    |
| `solidShade`   | black under a light ink, white under a dark one           | inks hold on shifted solid |

Measured over the 25 Radix accents: every accent and mode has a `solid` pick. Light mode takes
step 11 with white for mid hues (orange 4.51, blue 4.77, green 4.72), step 9 with step 12 for
the light accents (yellow 8.68, amber 7.21, sky 7.55), step 9 with white from plum to indigo;
dark mode keeps step 9 with step 1 (or white from plum to indigo). The generator fails when a
pair misses its bound, so a new scale cannot ship an unreadable ground.

### 2. Page values live in palette groups

The page's values move, unchanged, from `colors` and `brand` into two new groups, `palette`
(the `colors` keys) and `brandPalette` (the `brand` keys). `colors` and `brand` are always
mappings: **`pageRoles`** is the identity (`colors.x ← palette.x`, `brand.x ← brandPalette.x`),
and each ground has its own. Stock gray and brand bundles write the palettes; `themes.*` and
the brand bundles include `pageRoles`. FF's values are untouched (oracle: every resolved
`colors` and `brand` value of every stock gray, brand and mode is equal before and after).

Two consequences:

- **One mapping per group per element.** A region element carries the region's scale or
  palette themes and exactly one role theme for `colors` and one for `brand`. Nothing layers.
- **Returning to the page is one theme.** Popup roots (Popover, Select and Menu lists,
  Dialog, Drawer, Tooltip) and an opaque card placed on a colored ground apply `pageRoles`
  on their own element, so they read the nearest palette (the page's, or the region's own
  gray and brand), whatever ground they open from. Elevation is unchanged: `layer` resolves
  where the root sets it, and `region()` never sets `surfaceScope` or `onSurface*`.

### 3. Grounds

| Role                           | `page`       | `tint`                   | `solid`                                  |
| ------------------------------ | ------------ | ------------------------ | ---------------------------------------- |
| region background              | the page     | `tint`                   | `solid`                                  |
| `foreground`, `cardForeground` | palette      | `onTint`                 | `onSolid`                                |
| `mutedForeground`              | palette      | `onTintMuted`            | `onSolidMuted`                           |
| `card`, `muted`, `accent`      | palette      | step 2, step 4, step 5   | `solid` 8%, 12%, 12% toward `solidShade` |
| `border`, `input`              | palette      | alpha 7                  | `onSolid` 40%                            |
| `hover`, `active`              | palette      | alpha 3, alpha 4         | `solidShade` 10%, 16% over the ground    |
| `brand.primary` (label fill)   | brandPalette | `solid`, `onSolid` on it | `onSolid`, `solid` on it                 |
| `controlOn*`, `mark*`          | brandPalette | `onTint`, `tint` on it   | `onSolid`, `solid` on it                 |
| `focusRing`                    | brandPalette | `onTint`                 | `onSolid`                                |

- **A fill that carries a label** (`primary`: Button primary, a selected day) is the proven
  solid pair on either ground; the label identifies the control (WCAG 1.4.11), so the fill need
  not stand out from the ground, and the brand color stays visible on a tint.
- **A mark identified by its shape alone** (`controlOn*`: the Switch track; `mark*`: a checked
  Checkbox or Radio, a Progress or Meter bar, Rating, the Tabs underline, Timeline) and the focus
  ring are **ink-on-ground**: the ground's ink with the ground's color on it (≥ 3:1 against the
  ground; measured ≥ 3.56 on solid, ≥ 7.02 on tint). `brand.mark` / `markForeground` are
  region-only (unset on the page, where those marks follow `primary`);
  `brand.controlOnForeground` is the Switch thumb, `#FFFFFF` in every stock theme.
- **Status colors** keep their roles. On `tint` they are checked by the oracle; on `solid`,
  content that needs status color (a field with an error, a destructive menu item) sits on an
  opaque card with `pageRoles` (the Glaze `Card` on a solid ground does this). Ink content —
  text, buttons, switches, checkboxes, badges, icons — stands on the ground directly.
- Per-component `color` is a page-ground feature in this version: a component with `color`
  inside a `tint` or `solid` region applies `pageRoles` with its brand, like a popup.
- `media` (photos, gradients) and `inverse` are out of v2: `inverse` is the dark mode on a
  region; `media` waits for a scrim contract that can be checked.

### 4. `region()`

```ts
// @celados/glaze/tokens/regions — its own entry, so apps without regions pay nothing
import * as slate from '@celados/glaze/tokens/grays/slate.stylex'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import { region } from '@celados/glaze/tokens/regions'

<section {...stylex.attrs(...region({ ground: 'solid', brand: blue, gray: slate, mode: 'system' }))}>
```

```ts
type Mode = 'light' | 'dark' | 'system'
type Region =
	| { ground?: 'page'; gray?: GrayModule; brand?: BrandModule; mode?: Mode }
	| {
			ground: 'tint' | 'solid'
			brand: BrandModule
			gray?: GrayModule
			mode?: Mode
	  }
// Modules are values (imports), never ids: a region costs only the themes it names.
// mode defaults to 'system'; every scale and palette the region names is set for that mode,
// and a nested region restates its brand when it changes mode (the type requires `brand`
// for tint and solid, so a ground never reads an unset or parent-mode scale).
declare function region(r: Region): StyleXStyles[]
```

`region()` returns the named scale and palette themes, the ground's role themes and the
ground paint (background, `color`, `color-scheme`). The stock root theme is
`region({ gray: themes, brand: violet })` on `<html>`: a region without `gray` inherits the
parent's palette and emits no palette theme, so the root names it.

### 5. Any color: `palette()`

`bun x glaze palette ember '#FF5A1F' [--gray '#8B8D98'] [--background '#FFFFFF']` writes
`ember.stylex.ts`, a module shaped like a stock brand (and gray) module, ground pairs included,
under the same contrast proof. It ports Radix's custom-palette generator (`radix-ui/website`
`components/generate-radix-colors.tsx`, MIT © WorkOS; colorjs.io, bezier-easing), credited in
provenance. A runtime entry (inline custom properties, as `motionTheme()` does) waits for a
caller that picks colors at request time.

## Plan

No compatibility layer: generated modules change shape; consumers move with the codemod and
the type checker ([downstream migration](ui-sdk-migration/downstream-migration.md)).

1. **Palettes.** `palette` / `brandPalette` groups, `pageRoles`, stock bundles rewritten by
   the generator. Oracle: resolved `colors`, `brand` and `surfaces` values unchanged for every
   stock gray × brand × mode, read from the CSS properties components actually set.
2. **Ground pairs** in `brandScale`, generated with the contrast proof (generator test).
3. **Grounds and `region()`** in `@celados/glaze/tokens/regions`; popup roots and `Card`
   apply `pageRoles`. Oracle in a browser: every ground × the 25 brands × modes with a Button,
   Switch, Checkbox, Field (with error), Badge and an open Select inside; text ≥ 4.5:1,
   control and focus ≥ 3:1 against what is actually behind them; the open Select's list reads
   as on the page. CSS budget (`verify:consumers`): unchanged for a consumer without regions,
   measured for one that uses `solid` only.
4. **Docs and stories**: theming "Regions and grounds"; Foundations/Regions.
5. **Site**: `/sink` tones become `region()`; `on-solid.stylex.ts` and the site's tone recipes
   for colored grounds are deleted.
6. **`palette()` CLI.**

## Not in scope

Several accents in one region (nest regions or per-component `color`); chart palettes;
`media` and `inverse` grounds; a runtime palette entry; FF's default look (the `page` ground
with FF neutral and `brandDefault` stays FF's values).

## Review

v1 was reviewed by Codex (gpt-6.2-sol, 2026-12-08). Its blockers and how v2 answers them:
FF not expressible through `grayRoles` (v2 keeps page values verbatim in palettes instead of
re-deriving them from a gray scale); fixed-step contrast failures (generated pairs with a
proof; ink-on-ground controls); same-group layering and nested inheritance (one mapping per
group per element; typed `region()` requires a brand for colored grounds); popup surfaces
and elevation (`pageRoles` on popup roots; `region()` leaves elevation alone). Should-fix:
status colors (opaque page card on `solid`, oracle on `tint`), static vs runtime palette
(CLI first), CSS cost (own entry, budget measured).

## Settled rule (2026-12-08)

Implementation measured two mappings of v2's ground table against the step-3 bounds over the 25
accents × 2 modes and found them unreadable; the dispatcher settled them, and the tables above
are the result:

1. **`tint` fills.** Step 9 with `contrast` missed 4.5:1 for the label in 30 of 50 cases (orange
   2.97, blue 3.26) and 3:1 for the fill against the tint in 16 (yellow light 1.18). Split by
   what identifies the control: a fill with a label is the solid pair; a mark identified by its
   shape, and the focus ring, are ink on ground (`onTint`, min 9.82:1).
2. **`solid` surfaces.** `onSolid` 10–16% over `solid` lowered the proven pair (30–37 of 50
   below 4.5:1). Surfaces and tints move `solid` toward `solidShade`, away from the ink, so the
   inks only read better on them; the proof measures both inks on each.
3. **Switch thumb.** A literal `#fff` became `brand.controlOnForeground`.
4. **Inherited gray.** `region()` without `gray` emits no palette theme; the root names it.
5. **CSS.** Everything for regions lives in `tokens/regions`; without it the budgets hold
   (default theme 28.8 KB, + button 57.3 KB); an app with one solid region measures 63.4 KB, of
   which the regions entry is 3.3 KB.

Results: palette oracle 0 values moved; region oracle (300 regions: page, tint, solid × 25
brands × light, dark, system under both schemes) holds text ≥ 4.50, marks and focus ≥ 3.56 on
solid and ≥ 7.02 on tint, and every open list equal to its page twin; the pre-decision mapping
fails it 218 times.

### After the cross-model review (2026-12-08)

A read-only review measured seven gaps in Chrome; each fix carries a check that fails without
it.

1. **Translucent colors.** `glaze palette transparent '#00000000'` proved white on it at 21:1
   (alpha ignored; real 1.04:1). `parseHex` takes opaque hex only, `groundPairs` refuses a
   non-opaque step, the CLI requires `#rrggbb` (`scripts/ground-pairs.test.mjs`,
   `scripts/palette.test.mjs`).
2. **Primary under the pointer.** A press mixed the fill toward the background, which on a
   region is toward the label (solid orange light: hover 3.87, pressed 3.49). `brand.primaryActive`
   (region-only) and `primaryShifts` in the proof: on `tint` the fill moves 8% / 16% toward
   `solidShade` (min 5.38 / 6.12); on `solid` the ink reads on `solid` at as little as 4.50, so
   the label is `solid` moved 16% toward the shade and the ink moves 8% / 16% toward `solid`
   (min 5.69 / 5.21). The region oracle hovers and presses every primary with a real pointer.
3. **Clickable Card hover.** The hover tint replaced the Card's opaque fill; it is now an inset
   wash over it. A hovered Card on `solid` reads as the page's hovered Card (muted text 4.35:1
   in light on both: FF's own hover wash, unchanged).
4. **Nested `brandDefault`.** Applied alone under another brand it kept that brand's roles (a
   `brandPalette` theme does not re-resolve the inherited `brand` mapping). `brandDefault` is
   now a bundle carrying `pageRoles`, as every brand bundle does; the palette oracle nests every
   brand in orange and every gray in mauve.
5. **Off Switch.** Its accent track read 1.34:1 on a solid ground and its thumb was the ground.
   Region-only `controlOff*`: an outline of the ink with an ink thumb (min 4.50 on `solid`, 9.82
   on `tint`); the page keeps FF's.
6. **Standalone ColorPicker panel.** It inherited the region's ink onto its raised fill; its
   root applies the page's roles (its surface scope kept). It is in the oracle's regions.
7. **`brand: themes` on a colored ground** typechecked and rendered transparent. `RegionBrand`
   requires bundles that start with a `brandScale` theme (`tests/types/regions.ts`).

Also: `region()` in the server render (`tests/ssr/layers/regions.test.tsx`) and through
hydration (`tests/ssr/hydration/components/regions.*`): a tint and a solid region, each with a
Select open inside (Foundations/Regions **SelectInside**).
