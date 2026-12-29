---
type: Guide
title: Theming contract
description: Glaze's tokens, stock themes, app tokens, space, type, scaling and per-component color.
---

# Theming contract

Moved from the README. Tokens are public as `@celados/glaze/tokens.stylex`,
`@celados/glaze/tokens` and `@celados/glaze/tokens/*` ([README](../README.md#public-surface)).

Glaze's foundation tokens follow [Fluid Functionalism](fluid-port.md). Every visual
decision a theme may change is a variable in `@celados/glaze/tokens.stylex`:

| Group                                                                                                        | What it holds                                                                                                                                                | Stock themes (module under `@celados/glaze/tokens/`)                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `colors`                                                                                                     | Neutral semantic colors and hover/active tints: the roles components read, always a mapping                                                                  | `pageColors` (`page-roles.stylex`, in every mode bundle) maps them onto `palette`                                                                                                                                              |
| `palette`                                                                                                    | The page's neutral values (the `colors` keys)                                                                                                                | `lightPalette`, `darkPalette`, `systemPalette` in `themes.light/dark/system` (`themes.stylex`); tinted in `grays/<id>.stylex`                                                                                                  |
| `brand`                                                                                                      | Brand roles: `primary*`, `soft`, `softActive`, `text`, `border`, `focusRing`, `controlOn*`, `accent*`, region-only `mark*`; always a mapping                 | `pageBrand` (`page-roles.stylex`, in every mode and brand bundle) maps them onto `brandPalette`; per-component `color` themes                                                                                                  |
| `brandPalette`                                                                                               | The page's brand roles (the `brand` keys)                                                                                                                    | `brandDefault` (`themes.stylex`); `brandRoles` over a scale in `brands/<id>.stylex` `light/dark/system` (25 Radix accents)                                                                                                     |
| `danger`, `success`, `warning`, `info` (+ opt-in `dangerScale`, `successScale`, `warningScale`, `infoScale`) | Status colors: the `brand` roles plus `high`, `onHigh`, `ring` (`tokens/status.stylex`); the Radix 12-step scales are opt-in (`tokens/status-scales.stylex`) | `statusLight/Dark/System` (`tokens/status-themes.stylex`), roles only, carried by every mode bundle; opt-in `statusScaleLight/Dark/System` (`tokens/status-scale-themes.stylex`), `<name>Roles` (`tokens/status-roles.stylex`) |
| `brandScale`                                                                                                 | The brand's 12-step scale + alpha steps + `contrast` (Radix model) + ground pairs; roles map onto it                                                         | in `brands/<id>.stylex`; an app's own with `brandRoles` (`brand-roles.stylex`)                                                                                                                                                 |
| `grayScale`                                                                                                  | An app's own neutrals: 12-step gray scale + alpha steps + `background` and `panel` (Radix model)                                                             | unset; `grayRoles.light/dark/system` (`gray-roles.stylex`) map `colors` and `surfaces` onto it                                                                                                                                 |
| `surfaces`                                                                                                   | 8-level surface ladder                                                                                                                                       | in `themes.light/dark/system`                                                                                                                                                                                                  |
| `shadows`                                                                                                    | 8-level shadow ladder paired with surfaces (dark is a different recipe)                                                                                      | `lightShadows`, `darkShadows`, `systemShadows` (`elevation.stylex`), in every mode bundle                                                                                                                                      |
| `layer`                                                                                                      | Raised roles (`popover`, `dialog`) relative to the surface a region sits on                                                                                  | `surfaceScope[1..8]` (`elevation.stylex`)                                                                                                                                                                                      |
| `shape`                                                                                                      | Corner radii by role (`button`, `input`, `item`, `container`, menus, `small`, `panel`, `sheet`, `mark`, `kbd`)                                               | `shapes.none/small/rounded/large/pill/sharp` (`shapes.stylex`)                                                                                                                                                                 |
| `size`                                                                                                       | Control height, paddings, gaps, icon size, Button/Switch geometry, type scale                                                                                | `sizes.default`, `sizes.compact` (`sizes.stylex`)                                                                                                                                                                              |
| `scaling`                                                                                                    | The scaling unit: `1px` at 100%; every scaled length is `calc(<n> * unit)`                                                                                   | `scalings['90%'…'110%']` (`scaling.stylex`)                                                                                                                                                                                    |
| `spacing`                                                                                                    | `space1`…`space9`, the page rhythm (4 8 12 16 24 32 40 48 64 px)                                                                                             | —                                                                                                                                                                                                                              |
| `typography`                                                                                                 | `fontSize1`…`9` with paired `lineHeight1`…`9` and `letterSpacing1`…`9`                                                                                       | —                                                                                                                                                                                                                              |
| `font`                                                                                                       | `sans`, `mono`, and the calibrated `wght`/`opsz` weight pairs                                                                                                | —                                                                                                                                                                                                                              |
| `motion`                                                                                                     | Spring tiers (`fast`, `moderate`, `slow` + exits) and CSS durations                                                                                          | —                                                                                                                                                                                                                              |

**Palettes and roles.** The stock themes write the page's values into `palette` and
`brandPalette`; components read `colors` and `brand`, which are always mappings. `pageRoles`
(`@celados/glaze/tokens/page-roles.stylex`: `pageColors`, `pageBrand`) maps them onto the
palettes key for key and rides every stock mode, gray and brand bundle, so on the page nothing
changes. A mapping resolves where it sits: an element that applies `pageRoles` reads the
palettes it inherits, which is how a popup or a card returns to the page from a colored ground
([color regions](color-regions.md)). An app theme writes the palettes, never `colors` or
`brand`, and keeps `pageRoles` on the same element (a mode bundle carries it).

`fixed` (constants, not variables) names the few colors that must not follow a theme:
scrims and shadow ink over arbitrary content, white and black on imagery.

**Global theme.** Spread one bundle per group on the document root (`<html>` or `<body>`),
so every region and popup starts from it:

```tsx
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'

const root = stylex.props(...themes.dark, ...violet.dark, ...sizes.compact)
```

**Pay for what you apply.** StyleX writes every theme of each module an app's graph
reaches into the stylesheet, used or not. Each stock theme group therefore has its own
module: `themes.stylex` is FF's neutral modes and `brandDefault` (~21 KB of CSS), each
brand and gray is one module (~3 KB each), and `elevation.stylex` (shadows, surface
scopes), `brand-roles.stylex`, `shapes.stylex` and `sizes.stylex` stand alone, so an app
with its own palette imports those without the stock neutrals. `@celados/glaze/tokens/catalog`
gathers `brands` and `grays` by id for theme pickers (Storybook, `examples/studio`) and
costs every stock theme (~90 KB); an app that applies a known theme never imports it.
`verify:consumers` holds the default theme to a CSS budget.

Mode, brand, shape, density and surface scope are separate groups, so they compose in any
order. Two themes of the **same** group on one element have no defined winner: an app theme
that changes colors replaces the mode's palette theme rather than layering on it, restating
the whole group (see `.storybook/custom-theme.stylex.ts`). Fonts and motion have no stock
themes; `createTheme(font, …)` once, at the root. Only variable fonts are supported, and a
family must bring its own weight pairs. Motion is retuned per tier with `motionTheme()` from
`@celados/glaze/tokens` (`<html style={motionTheme({ moderate: { duration: 0.24, bounce: 0.1,
exit: { duration: 0.16 } } })}>`, or on any subtree): one tier's spring data, exit time and its
spring curve for CSS (`<tier>SpringDuration` / `<tier>SpringEasing`, the spring as `linear()`,
which popup enters and the Switch thumb run) all come from `motionTokens()`, the entry that
writes the defaults, so they move together. **A static `createTheme(motion, …)` must restate
every key of each tier it touches from `motionTokens()`**: retuning only the `<tier>` string or
`<tier>Exit` leaves every CSS spring on the old curve, with no error. In this repository
`bunx vp run lint` checks it (`scripts/lint-motion-themes.mjs`); an app's own static theme is not
checked, so prefer `motionTheme()`.

**Scoped theme.** The same bundles on any subtree retheme only that subtree — a compact
toolbar, a pill-shaped card, a dark panel. A `size`/`shape` prop pins one foundation
component (`button({ size: 'compact', shape: 'pill' })`). A dialog applies
`surfaceScope[5]` so menus opened inside it land one surface step higher. UI SDK renders
popups in place (no portals; they rise into the top layer), so a popup inherits the theme of
the region it opens from: a Select in a compact region opens a compact list.

**Theme or `styles`?** Use a theme when the decision is a role ("our buttons are pill",
"our brand is violet", "success is teal") — it reaches every component, including ones
added later. Use `styles` for one instance's layout or a one-off look. Customize through
the public surface only: theme tokens (`createTheme`), variants and documented props. A
look an application needs beyond that is a Glaze change, not a patch of a component's
internals in `styles`.

**Radius levels.** `shapes` follows [Radix Themes' radius scale](https://www.radix-ui.com/themes/docs/theme/radius):
`shapes.none` (square), `shapes.small` (0.75×), `shapes.rounded` (FF, the default),
`shapes.large` (1.5×), plus FF's capsule `shapes.pill` and `shapes.sharp` (every radius 1px,
menus included). A level scales every `shape` role (focus rings stay 2px outside their item),
so one spread re-corners the whole app; full circles (avatars, carousel dots, switch and
slider thumbs, the color picker's thumb) stay round at every level except `sharp`, which
squares them (`shape.round`). Apply one level per
region, like any other group:

```tsx
import { shapes } from '@celados/glaze/tokens/shapes.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'

const root = stylex.props(...themes.light, ...shapes.small)
```

The same names pin one component (`button({ shape: 'large' })`, `shapeThemes`, `ShapeName`).

**Brand and gray.** Glaze follows [Radix Themes' color model](https://www.radix-ui.com/themes/docs/theme/color):
a brand is a whole 12-step scale, not a few colors, and components read only _roles_
mapped onto its steps, so one choice recolors every accent-tinted part together while
neutral surfaces stay neutral. With no brand (`brandDefault`) Glaze is FF exactly: ink
primary actions, neutral rows, FF's #6B97FF switch and focus ring. That one accent is
`brandDefault`'s `accent`: the switch track, focus rings, drop and swatch rings and the copy
highlight read it, and the hover shade is `color-mix` of it with 8% black. `brandDefault` is
a bundle like a brand module's `light` (one for every mode): FF's `brandPalette` theme with
`pageRoles` beside it, so applied under another brand it maps the brand roles back onto FF's
(`stylex.props(...themes.light, ...brandDefault)`). Restate its palette with another `accent`
(the other roles keep referencing `brandPalette.accent`), with `pageRoles` beside it, and one
override recolors all of them; hover and selected highlights stay neutral. Every brand bundle
carries `pageRoles`: a `brandPalette` theme applied alone in a subtree changes nothing the
components there read.

```tsx
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import * as slate from '@celados/glaze/tokens/grays/slate.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'

const root = stylex.props(
	...slate.dark, // in place of themes.dark
	...blue.dark, // a Radix accent, in the mode's variant
	...sizes.compact,
)
```

A brand module (`tokens/brands/<id>.stylex`) exports the `light`, `dark` and `system`
bundles (its scale with `brandRoles`) and the bare scales `scaleLight`, `scaleDark`,
`scaleSystem`; a gray module (`tokens/grays/<id>.stylex`) exports the `light`, `dark` and
`system` mode bundles. The brands are FF's `brandDefault` and the 25 Radix accents (gold, bronze, brown, yellow, amber,
orange, `blood-orange` = tomato, red, `rose` = ruby, crimson, pink, plum, purple, violet,
iris, indigo, blue, cyan, teal, jade, green, grass, lime, mint, sky), generated from
[`@radix-ui/colors`](https://www.radix-ui.com/colors), plus the composed `signage` brand: Radix yellow
under `signageRoles` (`brand-roles.stylex`), where only labelled fills (`primary`, `accent`) take the
scale and the control states (`controlOn`, `focusRing`, the switch thumb on it) are the page's ink and
`soft` / `softActive` stay neutral, so one screen shows one yellow. A gray is a whole mode bundle that
replaces `themes.light`/`themes.dark`: neutral (`themes`) is FF's own; `mauve`, `slate`, `sage`,
`olive` and `sand` keep FF's ladder lightness and take that Radix gray's temperature.
Pair them as Radix does (slate with blue/indigo/sky, mauve with violet/purple/plum/pink,
sage with teal/jade/mint, olive with green/grass/lime, sand with amber/yellow/orange).

The roles (`brand` in `tokens.stylex`) are the public color surface; each component
reads one, and an unset role falls back to FF's neutral where it is read.

**A brand marks state; it never fills a selection.** As in FF (and UI SDK's sink), highlighted
and selected surfaces are neutral whatever the brand: a lit row, the fluid hover, a selected or
checked row, a selected tab, a pressed Toggle, a date range, a slider's value fill and a drop
target read `colors.hover` / `colors.active`. The brand goes on marks: the primary button, a
checked control's fill, the radio dot, the underline bar, the switch, the focus ring, the current
step, accent text. (A branded selected row read as an alert.)

| Role                 | Step         | Reads it                                                                                           |
| -------------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| `primary`            | 9            | Button `primary`, checked checkbox/radio fill, selected day, complete Steps, progress, Card action |
| `primaryHover`       | 10           | Button `primary` hover                                                                             |
| `primaryForeground`  | contrast     | Text and glyphs on `primary` (the tick, the radio dot)                                             |
| `soft`               | alpha 3      | Banner `high` wash, a message flash, agent prose text selection                                    |
| `softActive`         | alpha 4      | Not read by Glaze components (an app's own pressed soft tint)                                      |
| `text`               | 11           | Link-variant text, the current step, a pressed Toggle's label                                      |
| `border`             | alpha 8      | A focused text field's / combobox's / PIN cell's ring                                              |
| `focusRing`          | 8            | Keyboard focus rings (FF #6B97FF unbranded)                                                        |
| `controlOn(Hover)`   | 9 / 10       | Switch track (FF #6B97FF unbranded)                                                                |
| `accent(Foreground)` | 9 / contrast | Accents in extension components                                                                    |

**Your own brand color.** An app whose brand is not a Radix accent supplies a scale, not
roles. Generate it with Glaze's CLI, which runs Radix's custom-palette generator and adds the
ground pairs under the same contrast proof as the stock brands:

```sh
bun x glaze palette ember '#FF5A1F'                   # writes ember.stylex.ts
bun x glaze palette ember '#FF5A1F' --gray '#8B8D98'  # and ember-gray.stylex.ts
```

`--background` and `--dark-background` name the page colors the scale is made against
(default FF's `#FAFAFA` and `#171717`); `--out` the directory. The module is shaped like a
stock brand: `scaleLight`, `scaleDark`, `scaleSystem` (`brandScale` themes) and the `light`,
`dark`, `system` bundles that pair them with `brandRoles` and `pageRoles`:

```tsx
import * as ember from './ember.stylex'

<html {...stylex.props(...themes.system, ...ember.system)}>
```

A hand-made scale works the same way: a `createTheme(brandScale, …)` per mode with
`brandRoles` and `pageRoles` on the same element (a mode bundle carries `pageRoles`). The
roles resolve against the scale they sit beside, in the variant matching the mode.
`.storybook/custom-theme.stylex.ts` is a complete example. Do not set roles one by one or
restyle components: a look the roles cannot express is a Glaze change. A scale without
ground pairs cannot carry a colored region.

**Status colors.** `danger`, `success`, `warning` and `info` are scales like a brand, not single
values: each is a role group of the same vocabulary as `brand` (`danger.primary`, `primaryHover`,
`primaryForeground`, `soft`, `softActive`, `text`, `border`, plus `high` / `onHigh` for
`highContrast` and `ring`) on a Radix scale (red, grass, amber, blue), so a soft error banner, a warning
badge or an error message reads a role instead of hand-mixing `color-mix`:

| Status    | Radix scale | Why                                                                |
| --------- | ----------- | ------------------------------------------------------------------ |
| `danger`  | red         | FF `#EF4444`: OKLCH hue 25 / L .64 (red 23 / .63)                  |
| `success` | grass       | FF `#22C55E`: hue 150 (grass 147; green is 158 and greener)        |
| `warning` | amber       | FF `#F59E0B`: hue 70 (amber 84; orange 45 is further and redder)   |
| `info`    | blue        | FF `#3B82F6`: hue 260 (blue 252; indigo 267 is darker and purpler) |

| Role                | Step     | Reads it                                                                            |
| ------------------- | -------- | ----------------------------------------------------------------------------------- |
| `primary`           | 9        | Solid fill: a status dot, a strength bar, an error border, `color="danger"` buttons |
| `primaryHover`      | 10       | Hovered solid fill                                                                  |
| `primaryForeground` | contrast | Text and glyphs on `primary`                                                        |
| `soft`              | alpha 3  | Soft wash: Banner `high`, rich Toast, an invalid field, a destructive row           |
| `softActive`        | alpha 4  | Pressed or hovered soft tint                                                        |
| `text`              | 11       | Error text, a required mark, a diff's added/removed ink                             |
| `border`            | alpha 8  | A status ring or outline (an invalid field's ring, a badge's edge)                  |

FF defines each status' solid fill, so the stock modes keep it as step 9 (light `#EF4444`, dark
`#FCA5A5` with FF's text on it, and likewise for the others); everything else is the Radix scale,
and step 10 is FF's solid moved by Radix's 9→10 lightness step. Only the roles (10 values per
status) ride every mode bundle (`themes`, the grays, `grayRoles`; `light`, `dark` and `system` as
`light-dark()` pairs), so the status CSS belongs to the default theme and no component imports a
bundle. The full 12-step scales (`dangerScale` …; steps 1–12, alpha 1–12, `contrast`) are opt-in
modules no component reads: import `tokens/status-scales.stylex` to read raw steps and apply
`statusScaleLight|Dark|System` (`tokens/status-scale-themes.stylex`, after the mode bundle; the
roles come out equal). An app that recolors a status ("success is teal") supplies a scale for it
and the stock roles, in the mode's variant:

```ts
import { successRoles } from '@celados/glaze/tokens/status-roles.stylex'
import { successScale } from '@celados/glaze/tokens/status-scales.stylex'

export const tealSuccess = stylex.createTheme(successScale, {
	/* 12 steps, 12 alpha, contrast */
})
// Root: stylex.props(...themes.light, tealSuccess, successRoles)  (same element, after the mode bundle)
```

(`.storybook/custom-status.stylex.ts` is a complete example.) Like any group, a status scale
theme restates every key.

**Migration to status scales.** The single status values are gone:

| Before                                                  | Now                                                                        |
| ------------------------------------------------------- | -------------------------------------------------------------------------- |
| `colors.destructive` as text / icon                     | `danger.text`                                                              |
| `colors.destructive` as a fill, dot or border           | `danger.primary` (`danger.border` for a ring)                              |
| `colors.destructiveForeground`                          | `danger.primaryForeground`                                                 |
| `colors.destructiveLight`, `color-mix(destructive 10%)` | `danger.soft` (`danger.softActive` for the stronger tint)                  |
| `colors.success` / `warning` / `info` (+ `*Foreground`) | `success` / `warning` / `info` roles the same way                          |
| An app theme's `destructive: '#…'` keys in `colors`     | A `dangerScale` theme (+ `dangerRoles`); the `colors` themes drop the keys |

`danger` replaces `destructive` (the Menu and Banner prop values `tone="destructive"` and
`status="error"` are unchanged). Import the roles from `@celados/glaze/tokens/status.stylex` (also
exported from `@celados/glaze/tokens`; the scales are not).

**A theme restates its whole group.** `stylex.createTheme(group, {…})` puts the group's
default class on the element with the theme's, so every key the theme leaves out falls back
to the group's light default there, not to the ancestor's value. A partial theme (say
`createTheme(palette, { foreground })` on `<body>` under `themes.system`) therefore resets the
scrims below it to their light values in dark mode, and a partial `brandPalette` theme drops
the brand's other roles. Apply complete bundles: a mode bundle (`themes`, a gray,
`grayRoles`), a brand bundle.

**Your own neutrals.** An app whose surfaces, text and borders are its own palette supplies a
gray scale, as it supplies a brand scale, and applies `grayRoles` in place of `themes`:
Glaze's neutral `colors` and its `surfaces` ladder read the scale, while status colors,
scrims, interaction tints (`hover`, `active`, `tint`) and shadows stay the stock mode's.
Take the gray scale from [Radix's custom color tool](https://www.radix-ui.com/colors/custom)
(the same output as the brand scale), and write the palette's exact colors into the steps
they play:

| Glaze role                                            | `grayScale` key             |
| ----------------------------------------------------- | --------------------------- |
| `background`, surface 1                               | `background`                |
| `card`, surface 3 (surfaces 4–8 lift it toward white) | `panel`                     |
| `muted`                                               | `step2`                     |
| `accent`, `ring`, `input`, `checkerA`                 | `step5`                     |
| `selected`                                            | `step6`                     |
| `border`                                              | `alpha6`                    |
| `borderStrong`                                        | `step8`                     |
| `mutedForeground`                                     | `step11`                    |
| `foreground`, `cardForeground`, `accentForeground`    | `step12`                    |
| `accentTint`, `selectedFill`, `checkerB`              | `alpha2`, `alpha5`, `step1` |

```ts
import { grayScale } from '@celados/glaze/tokens.stylex'

export const siteGray = stylex.createTheme(grayScale, {
	background: 'light-dark(#ffffff, #08090c)', // the page
	panel: 'light-dark(#ffffff, #111319)', // cards and popovers
	step2: 'light-dark(#f5f6f8, #111319)',
	step6: 'light-dark(#e4e6eb, #22252e)',
	alpha6: 'light-dark(#e4e6eb, #22252e)', // the line; opaque is fine
	step11: 'light-dark(#7a7f8c, #7d8290)',
	step12: 'light-dark(#0d0f14, #f3f4f7)',
	/* … every other step and alpha step … */
})
```

```tsx
import { brandRoles } from '@celados/glaze/tokens/brand-roles.stylex'
import { grayRoles } from '@celados/glaze/tokens/gray-roles.stylex'

<html {...stylex.props(...grayRoles.system, siteGray, siteBrandScale, brandRoles, s.root)}>
```

Set every key (an unset step is invalid and its roles drop to their fallbacks); use
light-dark() pairs with `grayRoles.system`, or one theme per mode with
`grayRoles.light|dark`. The scale sits on the same element as `grayRoles` or above it.
`stories/foundations/` (**Foundations/App Tokens**, Own Neutrals) is celados.com's palette,
checked by `tests/system-themes.spec.ts`.

**Migration from 0.8.** The former beUI `colors.primary`/`palettes`/`light`/`dark` exports are
gone: use `colors.foreground` (the ink) or `brand.accent` by use, a brand module and `themes`.

**Migration from 0.12.** The stock themes moved out of `tokens/themes.stylex` into one module
per group; importing anything from the old module put every brand and
gray in the stylesheet:

| 0.12                                                                        | 0.13                                                                                   |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `brands.violet.light` (`tokens/themes.stylex`)                              | `violet.light`, `import * as violet from '@celados/glaze/tokens/brands/violet.stylex'` |
| `brands.default.light` / `.dark` / `.system`                                | `...brandDefault` (`tokens/themes.stylex`), one bundle for every mode                  |
| `grays.slate.dark`                                                          | `slate.dark`, `import * as slate from '@celados/glaze/tokens/grays/slate.stylex'`      |
| `brands[id]`, `grays[id]`, `BrandId`, `GrayId` (a picker)                   | the same names from `@celados/glaze/tokens/catalog` (every stock theme)                |
| `brandRoles`                                                                | `tokens/brand-roles.stylex`                                                            |
| `lightShadows`, `darkShadows`, `onSurface1…8`, `surfaceScope`               | `tokens/elevation.stylex` (with `systemShadows`)                                       |
| `shapes`, `rounded`, `pill`, `shapeNone/Small/Large`, `themes.rounded/pill` | `tokens/shapes.stylex` (`shapes.rounded`, `shapes.pill`)                               |
| `themes.default`, `themes.compact`, `defaultSize`, `compact`                | `sizes.default`, `sizes.compact` (`tokens/sizes.stylex`)                               |
| `modeThemes` (`tokens`)                                                     | `themes` (`tokens` or `tokens/themes.stylex`)                                          |

Storybook's `preset: custom` toolbar item applies one app-level theme — a serif variable font,
pill corners, compact density, its own status colors and brand — at the root; every
page and popup follows it.

## Regions and grounds

A region is an element that stands on a **ground**: the page, its brand's **tint** (step 3) or its
brand's **solid** color. `region()` from `@celados/glaze/tokens/regions` returns the styles for
one element: the gray and brand bundles it names for its mode, one role theme for `colors`, one
for `brand`, and its paint (the ground color, the ink, and `color-scheme` for a pinned mode).
Its own entry: an app that never calls it pays nothing (a solid region costs ~3.3 KB of CSS on
top of the brand module, measured by `verify:consumers`).

```tsx
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import { region } from '@celados/glaze/tokens/regions'
import { themes } from '@celados/glaze/tokens/themes.stylex'

<html {...stylex.props(...region({ gray: themes, brand: violet }))}>        // the root
<section {...stylex.props(...region({ ground: 'solid', brand: violet }))}> // a colored block
<aside {...stylex.props(...region({ ground: 'tint', brand: blue, mode: 'dark' }))}>
```

- **Modules, never ids.** `gray` and `brand` take a module with `light`, `dark` and `system`
  bundles: a stock gray or brand, `themes`, a `glaze palette` module or an app's own. `mode`
  defaults to `system`, which follows the page's `color-scheme`.
- **A tint or solid ground names its brand** (the type, `RegionBrand`, requires a module whose
  bundles start with its `brandScale` theme: a stock brand, a `glaze palette` module, or an
  app's own `[scaleLight, brandRoles, ...pageRoles] as const`; a gray, `themes` or
  `brandDefault` has no scale to stand on): the ground is that brand's scale in that mode. **A gray left out is inherited**: the region emits no palette theme. Name
  the gray at the root and to change the neutrals or the mode; a named gray is a mode bundle,
  which restarts the surface ladder at the page level as any scoped mode bundle does. A region
  that pins a mode names its brand and its gray.
- **What the grounds map** (the settled rule, [color regions](color-regions.md)):

  | Role                                  | `tint`                                    | `solid`                                                      |
  | ------------------------------------- | ----------------------------------------- | ------------------------------------------------------------ |
  | text, muted text                      | `onTint`, `onTintMuted`                   | `onSolid`, `onSolidMuted`                                    |
  | surfaces (`card`, `muted`, hover, …)  | steps 2, 4, 5 and alphas                  | `solid` moved 8–16% toward `solidShade`                      |
  | a fill with a label (`primary`)       | `solid` with `onSolid` on it              | `onSolid` with `solid` (moved 16% toward `solidShade`) on it |
  | that fill hovered, pressed            | `solid` moved 8%, 16% toward `solidShade` | `onSolid` moved 8%, 16% toward `solid`                       |
  | a mark (`controlOn*`, `mark*`), focus | `onTint` with `tint` on it                | `onSolid` with `solid` on it                                 |
  | the off Switch (`controlOff*`)        | an `onTint` outline and thumb             | an `onSolid` outline and thumb                               |

  Every pair is generated per brand and mode under a contrast proof (`brandScale`'s ground
  pairs): text ≥ 4.5:1 on the ground and its surfaces; a fill with a label carries it at
  ≥ 4.5:1 and need not stand out from the ground (the label identifies it); a mark identified
  by its shape alone (a Switch track, a checked Checkbox, a Progress bar) and the focus ring
  stand ≥ 3:1 against the ground. The hovered and pressed fills are in the proof too
  (`primaryShifts`): a solid region's label sits deeper than `solid` because the ink reads on
  `solid` at as little as 4.50:1, leaving the fill no room to move toward it. `brand.mark*`,
  `primaryActive` and `controlOff*` are region-only: unset on the page, where those parts look
  as before. `glaze palette` refuses a translucent color: its contrast depends on what is behind.

- **Popups and Cards return to the page.** Every popup root (Popover, Select, Menu, Combobox,
  Dialog, Drawer, Tooltip, HoverCard, NavigationMenu, Toast), every Card and CardGroup and the
  standalone ColorPicker panel apply `pageRoles` on their own element, so they read the
  nearest palettes whatever ground they open from; on a tint or solid ground a Card paints the
  page's `card` color (it stays transparent on the page), and a clickable Card's hover tint
  lies over that fill. Status content on a solid ground (a field with an error, a
  destructive item) goes on a Card; on a tint it reads in place.
- **Per-component `color` is a page feature.** A component with `color` reads the page's roles
  too, so inside a tint or solid region it looks as it does on the page. Nest a region for
  another brand's ground.
- Proof: Probes/Region Oracle with `tests/storybook/region-oracle.spec.ts` (every ground × 25
  brands × mode, the primary hovered and pressed and the Card hovered under a real pointer);
  server render and hydration: `tests/ssr/layers/regions.test.tsx`,
  `tests/ssr/hydration/components/regions.*`; examples: Storybook **Foundations/Regions**.

## Space and type

Glaze owns the page rhythm, so apps do not invent a spacing scale of their own. Two
groups, both Radix Themes' model, both ready in `@celados/glaze/tokens.stylex` and written in
the app's own StyleX:

```tsx
import { spacing, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const styles = stylex.create({
	section: { padding: spacing.space5, display: 'grid', gap: spacing.space3 },
	title: {
		fontSize: typography.fontSize8,
		lineHeight: typography.lineHeight8,
		letterSpacing: typography.letterSpacing8,
	},
})
```

There are no layout components (no Box, Flex, Grid or Text): the tokens are the whole surface.

| Step | `space` | `fontSize` (FF role) | `lineHeight` | `letterSpacing` |
| ---- | ------- | -------------------- | ------------ | --------------- |
| 1    | 4px     | 10px (micro)         | 12px         | 0.0025em        |
| 2    | 8px     | 11px (footnote)      | 14px         | 0.0025em        |
| 3    | 12px    | 12px (caption)       | 16px         | 0.0025em        |
| 4    | 16px    | 13px (body)          | 20px         | 0em             |
| 5    | 24px    | 14px (subtitle)      | 20px         | 0em             |
| 6    | 32px    | 16px (title)         | 22px         | 0em             |
| 7    | 40px    | 20px (heading)       | 28px         | -0.005em        |
| 8    | 48px    | 28px (display)       | 34px         | -0.0075em       |
| 9    | 64px    | 60px (Radix hero)    | 60px         | -0.025em        |

**Where the values come from.** FF writes spacing as Tailwind's 4px grid, and Radix's
ladder is exactly Tailwind's 1, 2, 3, 4, 6, 8, 10, 12 and 16 steps, so `space1`…`space9` are
both at once. The 6, 10 and 14px FF uses inside a control are component geometry (`size`),
not rhythm. The type steps are FF's own sizes (the `size` roles `micro` … `display`) and
Radix's 60px hero as step 9; the line heights are the ones FF's type scale pairs with those sizes
(`footnote` is FF's `micro`; 10/12 is FF's compact micro; 20/28 and 60/60 are Glaze's), the same
pairs as the `size` roles, so `fontSize4`/`lineHeight4` and `size.body`/`size.bodyLine` are one
13/20 line. FF sets no tracking, so `letterSpacing` is Radix's, picked by nearest size.
The steps are therefore **not** Radix's numbers: `fontSize3` is 12px here (16px in Radix, which
is `fontSize6`). Weights and families stay in `font` (`normal`, `semibold`, `bold`
are the pairs Radix calls regular, medium and bold; FF text uses only these three); a product keeps its own through
`createTheme(font, …)`.

## Scaling

`scalings` follows [Radix Themes' scaling](https://www.radix-ui.com/themes/docs/theme/spacing):
90%, 95%, 100% (default), 105% and 110%. One factor multiplies together the space and type
scales (sizes and line heights, not tracking), every radius and the `size` density group, so
controls, text and rhythm grow as one:

```tsx
import { scalings } from '@celados/glaze/tokens/scaling.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'

const root = stylex.props(...themes.light, ...scalings['110%']) // on <html>
```

Every scaled length is written `calc(<n> * unit)` against one variable, `scaling.unit` (`1px`
at 100%), so a level only sets that unit: five tiny themes, not a copy of every value per
step. At 100% the computed values are exactly the unscaled pixels (a spot check of 37
components in `components-*` stories, light and dark, default and compact, matches the
previous release element by element).

**Density and scaling compose by multiplication.** `sizes.default|compact` is FF's component
density (36px or 28px controls, and everything that steps with them); scaling multiplies
whichever density is applied: a compact control at 110% is `28px × 1.1`. They are separate
groups, so apply both on the root in any order. Radius levels (`shapes`) scale the same way.

Apply scaling on the root, like the other groups. A custom property is resolved where it is
declared and children inherit the result, so a **nested** region with a different level must
re-declare what reads the unit: `scalings[…]` restates the space and type ladders for you;
spread the region's `sizes` and `shapes` bundles beside it again. `scaling.stylex` is its own
module, imported only by apps that scale (Glaze's components never reach it).

**Migrating an app's own scale.** An app that kept its own spacing or type ladder (marketing
`text`, `leading`, `tracking` variables, a radius set) can map the values that match onto these
steps and keep only what is product-specific (clamped hero sizes, wordmark tracking).

## Application tokens

**What Glaze owns.** Glaze core owns the foundation groups in the
[Theming contract](#theming-contract), including the status colors
(`danger`, `success`, `warning`, `info`: scales and roles, [Status colors](#theming-contract)); every
mode bundle themes them, so apps use them and recolor one only with its own scale. Product semantics stay
in the application: a `highlight` color, a marketing palette, CTA sizes. Page rhythm is
Glaze's: spacing and the type ladder come from [`spacing` and `typography`](#space-and-type),
not an app-local scale. Define product semantics with `stylex.defineVars` in the app's own `*.stylex.ts` file.

**Following the mode.** Use the `system` bundles when the mode comes from the OS or from a
class switcher such as next-themes. `themes.system` (and a gray's or brand's `system`,
e.g. `slate.system`, `indigo.system`) holds both modes at once, every value written as
`light-dark(<light>, <dark>)`, so the tree follows the root's `color-scheme`; no mode class
is swapped, nothing waits for hydration and SSR paints the right mode. Write the app's own
colors the same way, and its brand scale too
(the [Radix custom tool](https://www.radix-ui.com/colors/custom) gives one scale per mode;
pair them step by step):

```ts
import { brandScale } from '@celados/glaze/tokens.stylex'
// src/tokens.stylex.ts
import * as stylex from '@stylexjs/stylex'

export const site = stylex.defineVars({
	page: 'light-dark(#ffffff, #08090c)',
	ink: 'light-dark(#0d0f14, #f3f4f7)',
	highlight: 'light-dark(#eef0ff, #171b33)',
	hero: 'clamp(44px, 7.2vw, 88px)', // mode-independent values stay plain
	ctaHeight: '52px',
})

export const brandScaleSystem = stylex.createTheme(brandScale, {
	step1: 'light-dark(#f7f8f9, #131623)',
	/* … step12, alpha1 … alpha12 … */
	step9: 'light-dark(#2b45f5, #6f83ff)',
	contrast: '#ffffff',
})
```

```tsx
// Root route: Glaze's system bundle, the app scale with the stock roles, the app root styles.
import * as stylex from '@stylexjs/stylex'
import { brandRoles } from '@celados/glaze/tokens/brand-roles.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import { brandScaleSystem, site } from './tokens.stylex'

const s = stylex.create({
	// OS preference until a switcher writes an explicit scheme.
	root: { colorScheme: 'light dark', backgroundColor: site.page, color: site.ink },
})

<html suppressHydrationWarning {...stylex.props(...themes.system, brandScaleSystem, brandRoles, s.root)}>
```

The two ways to drive `color-scheme`:

- **OS preference only:** the `colorScheme: 'light dark'` root style above. Nothing else.
- **A class switcher (next-themes):** keep the same root style and
  `<ThemeProvider attribute="class" defaultTheme="system" enableSystem>`. Before paint,
  next-themes' inline script adds `.dark` and writes `style.colorScheme = 'light'|'dark'`
  on `<html>` (its default `enableColorScheme`). The inline style overrides the root style,
  so the visitor's choice wins and `system` falls back to the OS. A switcher that only
  toggles a class must also write `document.documentElement.style.colorScheme`: a class
  alone does not reach `light-dark()`. `.dark` stays available to app CSS that keys on it.

`light-dark()` is Baseline 2024: the `system` bundles need Chrome/Edge 123, Firefox 120 or
Safari 17.5 and later (older browsers drop the values, so use `themes.light|dark` if you
must support them). The StyleX plugin keeps `light-dark()` native; an app that sets its own
`css.lightningcss.exclude` has to keep `Features.LightDark` in it.

A scoped region switches the same way, by setting `color-scheme` on itself. The `system`
bundles leave `colors.scheme` unset, so components inherit the root's scheme, and they
leave the `colors.overlay` rgb triplet unset: use `colors.overlayInk` (black in light,
white in dark) through `color-mix()` instead. Executable example with celados.com's palette:
`stories/foundations/` (Storybook **Foundations/App Tokens**), checked by
`tests/system-themes.spec.ts`.

**Pinned modes.** An app that picks the mode in its own state applies `themes.light|dark`
and, for its tokens, a dark `createTheme` next to it. Different groups compose, so the pair
switches together:

```ts
export const app = stylex.defineVars({ highlight: '#FDE68A' })
export const appDark = stylex.createTheme(app, { highlight: '#854D0E' })
// Root: stylex.props(...(dark ? themes.dark : themes.light), ...(dark ? [appDark] : []))
```

A pinned mode is known only after the app's state is, so an SSR page can flash the
wrong mode before hydration; prefer `system` for pages rendered on the server. Add
`colorScheme: colors.scheme` to the root styles so native controls follow the mode. To retint
Glaze itself, pick a brand and a gray, or supply your own brand scale and gray scale (see
Brand and gray, Your own neutrals); to change a status color, supply its scale (Status colors).

## Per-component color

Radix Themes lets any accent-capable component take `color` and `highContrast`; so does Glaze,
with one type everywhere:

```ts
type Color = 'danger' | 'success' | 'warning' | 'info' | 'gray' | ColorBundle
```

- a **status** name: the status scales of the mode bundle (above);
- `'gray'`: ink, FF's own neutral look. This is how an app gets an ink action next to brand
  actions; there is no separate ink token;
- a **brand bundle the app imported** (`blue.system`, or its `light` / `dark` variant of the
  active mode): a theme value, never an id string, so naming a color imports only that brand's
  CSS (a string lookup would pull the whole catalogue and all 25 brands into the app). `system`
  follows the page's `color-scheme`.

`color` is a theme of the `brand` group on the component's own root, so every part that reads a
brand role takes it together (a checked Checkbox, the Switch track, a Progress bar, the
underline tab bar); omitted, the component follows the region's brand. `highContrast` is Radix's:
the solid fill uses step 12 with step 1 on it, soft and text parts use step 12. A Slider's fill
is a selection and stays FF's neutral under any `color` (which colors its focus ring);
its `highContrast` makes the value ink (the fill, or the rows' handle line).
`colorStyles(color, highContrast)` (`@celados/glaze/tokens`) is the one helper the components
spread; use it for your own components.

```tsx
import { button } from '@celados/glaze/stylex/button'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'

// A blue app with one ink action and one destructive one beside the brand button.
;<div {...stylex.props(...blue.system)}>
	<button type="button" {...button()}>
		Publish
	</button>
	<button type="button" {...button({ color: 'gray' })}>
		Save draft
	</button>
	<button type="button" {...button({ color: 'danger' })}>
		Delete
	</button>
</div>
```

Every component in the list takes `color` and `highContrast` as props, and its style functions
(`@celados/glaze/stylex/<name>`) take them as options: Button (`button()`; the `primary` fill and
`link` text), Badge, Avatar, Toggle, Card, Banner (`status` maps to a status color), Checkbox,
Radio, Switch, Slider, Rating, Progress, Meter, Tabs and Timeline.

A component's `color` option styles its own parts; to recolor a popup it opens (a Select or
Menu list, a DatePicker calendar) as well, theme the region around it. Inside a tint or solid
region, a `color` returns the component to the page ([Regions and grounds](#regions-and-grounds)).
