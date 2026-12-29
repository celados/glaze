---
type: Guide
title: The Glaze System — rules for UI composed around Glaze
description: >
  Tokens and theming knobs, type, color, density, surfaces, motion, hover/press/focus
  gating, touch targets, breakpoints, the lint plugin and the UI audit.
---

# The Glaze System

Glaze components already follow these rules. They matter for what an app writes
around them: a page header, a custom list, a dashboard card, an animated badge.
Following them is what makes that code look and move like the components next to
it instead of like a second design. The model is Fluid Functionalism's System
layer (https://www.fluidfunctionalism.com/docs/motion and its sibling pages),
restated against Glaze's own API; where Glaze differs, this page wins.

Each rule gives the principle, the reason, and the Glaze surface that implements
it. Treat them as defaults with a reason: a deliberate exception is fine when the
reason does not apply, and it is written down where the app keeps its decisions
(see [Auditing an app](#auditing-an-app)).

## Theming

Theme by role, not per instance. Every component reads the foundation tokens in
`@celados/glaze/tokens.stylex` (`colors`, `brand`, `brandScale`, `surfaces`, `shadows`,
`layer`, `shape`, `size`, `spacing`, `typography`, `scaling`, `font`, `motion`, `grayScale`,
plus the constants `media`, `zIndex`, `fixed`; the `.stylex` suffix is required by the compiler). The installed README's **Theming contract** has the
group table; these are the knobs an app turns:

- **Document root**: spread a mode bundle (`themes.light|dark|system` from
  `tokens/themes.stylex`, or a tinted gray such as `slate.*` from `tokens/grays/<id>.stylex`
  in its place, or the app's own neutrals as a `grayScale` theme with `grayRoles` from
  `tokens/gray-roles.stylex`), a brand (`...brandDefault`, a bundle, or `violet.*` from `tokens/brands/<id>.stylex`;
  every brand bundle carries `pageRoles`),
  optionally a radius level (`shapes.none|small|rounded|large|pill`, `tokens/shapes.stylex`)
  and `sizes.compact` (`tokens/sizes.stylex`). On the root, portals inherit them. A mode
  from the OS or a class switcher uses the `system` variants, which follow `color-scheme`.
- **Brand**: a stock brand (FF's `default` or one of the 25 Radix accents), or a generated
  module from `bun x glaze palette` (its `brandScale` per mode with `brandRoles` and
  `pageRoles`, like a stock brand). Components read only
  the roles mapped onto the scale (`primary` 9, `primaryHover` 10, `soft`, `text` 11,
  `border`, `focusRing`, …; README **Brand and gray**). Pick the nearest accent or
  generate a scale; hand-set roles drift from the scale.
- **Status and per-component color**: `danger|success|warning|info` roles come from
  `tokens/status.stylex`; recolor one with its `<name>Scale` theme
  (`tokens/status-scales.stylex`) plus `<name>Roles` (`tokens/status-roles.stylex`). Accent-capable components and
  `button()` take `color` (a status, `'gray'` for ink, or a brand bundle such as
  `blue.system`) and `highContrast` (README **Per-component color**).
- **Font and motion**: `createTheme(font | motion, …)`; variable fonts only, with their
  own weight pairs.
- **Scale**: `scalings['90%'…'110%']` (`tokens/scaling.stylex`) multiplies space, type,
  radius and density together. A level on a nested region re-spreads its `sizes`/`shapes`.
- **Scoped**: the same bundles on a subtree; a `size`/`shape` prop pins one component.
- **Product tokens** (a highlight color, a marketing type ladder, CTA sizes) are the app's
  own `defineVars`, colors as `light-dark(<light>, <dark>)`. An app palette replaces the
  mode's palette with a complete `createTheme(palette, …)` beside `pageRoles`
  (`tokens/page-roles.stylex`); components read `colors`, which `pageRoles` maps onto the
  palette. Two themes of one group on one element have no order.
- **Any color as a brand**: `bun x glaze palette <name> <hex> [--gray <hex>]` writes a module
  shaped like `tokens/brands/<id>.stylex` (Radix's custom generator, ground pairs proven).
- **Colored regions**: `region({ ground: 'tint' | 'solid', brand })` from
  `@celados/glaze/tokens/regions` puts a block on its brand's tint or solid color with proven
  inks; a gray left out is inherited (the root names it: `region({ gray: themes, brand })`).
  A colored ground's `brand` is a module with a scale (a stock brand, a `glaze palette`
  module), never a gray, `themes` or `brandDefault`.
  Popups and Cards return to the page by themselves; status content on a solid ground goes on
  a Card. Rules and the role table: `docs/theming.md` "Regions and grounds".
- **One module per theme.** StyleX emits every theme of each module the app imports, so
  `tokens/catalog` (all brands and grays, ~90 KB) is for theme pickers only. Shadows and
  surface scopes are `tokens/elevation.stylex`; an app with its own palette imports those,
  not `themes`.

Anything past these knobs (a ring, a fill, a size a component does not offer) belongs in
Glaze as an option, not in a `styles` patch of a component's internals.

## Type

- **Pick a role by purpose with `text()`.** `text({ role, tone, weight })` from
  `@celados/glaze/stylex/text` gives six roles: `display` 28/34
  (the page title), `heading` 20/28 (a section of a long page), `title` 16/22
  (a card, dialog or panel title), `subtitle` 14/20 (a lead line), `body` 13/20
  (the default) and `caption` 12/16 (metadata, hints, timestamps). Each role is a
  size and a whole-pixel line box, and a compact region steps every role down one
  notch. Why: a caption in a menu and a caption in a table land on the same
  rhythm, and 8 + 20 + 8 puts a padded body row exactly on the 36px control
  height. A raw `fontSize: 15` is a seventh role nobody else uses.
- **The element keeps its semantics.** An `<h2>` can wear `title`; a `<label>`
  can wear `caption`. Choose the tag for the document outline and the role for
  the look.
- **Three weights, set by the role.** Display is bold, heading and title are
  semibold, the rest normal; `weight: 'semibold'` marks a selected or emphasized
  item. Weights are `font.normal|semibold|bold` (font-variation-settings pairing
  `wght` with an optical size), never `fontWeight: 600`: the pairs keep a label's
  width when it turns semibold.
- **Two colors.** `tone: 'muted'` is the secondary ink, `danger` is for errors
  only, `inherit` keeps a fill's foreground (text on a solid button or a tinted
  badge). Never an opacity step of the foreground: translucent text changes with
  whatever is behind it and fails contrast on tinted surfaces.
- **No uppercase, no letter-spacing, no eyebrow labels above titles.** Hierarchy
  comes from size and weight. Small caps-and-tracking labels are a different
  design language and read as noise next to Glaze.
- **Product type is the app's own ladder.** A marketing hero or a data-dense
  numeral is a product token: an app `defineVars` built from
  `typography.fontSize1…9` / `lineHeight1…9` (the nine-step scale; each line
  height is the one FF pairs with that size), not a seventh `text()` role.
- **Text fields get 16px on touch screens.** `input()` and the Field controls do
  this already (iOS Safari zooms the page into a focused field under 16px). A
  custom editable element needs the same `@media (pointer: coarse)` size; never
  stop the zoom with `maximum-scale=1`, which also blocks pinch zoom.

Glaze ships no font. `font.sans` is Inter; load
`@fontsource-variable/inter/opsz.css` (the face with the optical-size
axis), otherwise the weight pairs fall back to plain weights and labels widen
when they get heavier.

## Color

- **Accent comes from roles, not hex.** Components read `brand.*` roles mapped
  from a 12-step scale; an app picks a stock brand or generates a scale (see
  [Theming](#theming)). A hand-set `#4F46E5` button is outside the theme, so dark
  mode, high contrast and a brand switch all miss it.
- **Status is a `color` prop.** `color: 'danger' | 'success' | 'warning' |
  'info' | 'gray'` (or a brand bundle) on any accent-capable component and on
  `button()`, `badge()` and friends. Red means error or destruction and nothing
  else; a red badge for "Hot" teaches users to ignore red.
- **State fills are overlays.** Hover is `colors.hover`, pressed/selected is
  `colors.active`: tints of the theme's ink that read correctly on every surface
  level, light and dark. A fixed gray hover disappears on a raised surface or
  glows in dark mode.

## Size and density

- **Two steps: default (36px controls) and compact (28px).** Everything steps
  together: text, icons, padding, gaps. Spread `sizes.compact`
  (`@celados/glaze/tokens/sizes.stylex`) on a region (a dense table, an
  inspector panel); portals opened from it follow. A `size` pin on one component
  is for the rare control that must differ from its region.
- **Custom rows match the ladder.** A bespoke list row or toolbar is
  `size.control` tall, padded with `size.itemPx` / `size.px`, gapped by
  `size.gap`. A popup row lines up with the trigger that opened it because they
  share this height; a 40px custom row next to them is a third height.
- **Page rhythm is `spacing.space1…9`** (4 8 12 16 24 32 40 48 64). Control-internal
  geometry stays inside the components; the app spaces regions, not controls.
- **Scaling is global.** `scalings['90%'…'110%']` multiplies space, type, radius
  and density at once. Use it instead of re-tuning sizes for a "smaller" app.

## Surfaces and corners

- **Raised parts sit on the 8-level ladder.** `surface({ level })` gives a part
  its background and paired shadow. Conventional offsets from the substrate:
  +2 for a popover, menu or drawer, +4 for a dialog. Glaze popups already resolve their
  level from where they open (a menu inside a dialog lands above the dialog);
  a custom popover uses `surface()` with `scope: true` so what opens inside it
  climbs too. Why: a hard-coded background melts into the same color when the
  popover opens inside a dialog.
- **Light mode carries elevation with shadow; dark with lightness.** Do not add
  borders or background tints to make a light-mode card "pop"; pick the level.
- **Nested corners are concentric.** When a rounded part sits close inside
  another, inner radius = max(0, outer − inset − border). The shipped pair
  (`shape.container` 12 → `shape.bg` 8) is for a 4px inset; any other inset
  computes its own. Past 24px, with uneven gaps, or when the inner part does not
  reach the corner, tune by eye.

## Motion

- **Three tiers.** `fast` 0.08s (hover, focus, fades, tooltips, selection
  indicators), `moderate` 0.16s critically damped (short travel, small
  expansion, panels that must land exactly), `slow` 0.24s with a little bounce
  (dialogs, side panels, stepped flows). The bigger the thing that moves, the
  slower the tier. JS animators read `fluidSpring` from `@celados/glaze/springs`;
  CSS transitions use `motion.fastDuration | moderateDuration | slowDuration` and
  `motion.colorFade` for color fades; an indeterminate indicator's loops use
  `motion.loopDuration` (2s travel or sweep) and `motion.loopBreathDuration` (4s
  dash breathing). A literal `300ms` is a fourth speed.
- **Exits are one tier quicker and do not bounce** (`fluidSpring.<tier>.exit`):
  a dismissal reads crisp instead of replaying the entrance backwards.
- **Enter with springs, so an interrupted animation reverses from where it is.**
- **Animate `transform` and `opacity` only.** Animating `top`, `left`, `width`
  or `height` leaves the compositor and is the usual source of jank.
- **Reduced motion means fewer and gentler, not none.** Under
  `prefers-reduced-motion` (`media.reduced`) drop travel and scale, keep opacity
  and color fades: they carry meaning.
- **Never stack two measured-height animations.** A wrapper animating to a
  measured height springs only when it toggles itself and snaps when a child's
  collapse changed the measurement; otherwise each level lags the one inside.
- **Deliberate off-tier values get one name.** A cinematic entrance can keep its
  own timing, defined once as a named constant next to the code that owns it;
  the same literal written twice is how the system decays.

## Hover in lists

- **One highlight per list, gliding to the item nearest the pointer.** Menu,
  Select, Combobox, Listbox, CommandMenu, Sidebar, Tabs, RadioGroup and the
  other Glaze lists do this already. Why: a per-row `:hover` blinks off in the
  gaps between rows and flickers as the pointer crosses them; the glide makes
  "what is lit is what a click hits" true everywhere.
- **For a custom list, first reach for Listbox or Menu**, which carry the
  highlight, keyboard model and gap clicks. A list the app owns (primitive
  rows, a composed `table()`, custom rows) takes the same highlight from
  `attachFluidHover(list, { axis, highlight: fluidHoverHighlight() })`
  (`@celados/glaze/motion/fluid-hover`, as `ref={motion((el) => …)}`; `axis` is `x`, `y` or
  `xy`), and from `@celados/glaze/stylex/fluid-hover` `fluidHoverList()` on that element and `fluidHoverItem(index)` on each
  row (`fluidHoverIndex(index)` when the row's own class already positions it).
  The highlight glides on `motion.fast`, a click in a gap goes to the lit row,
  focus inside a row lights it, a disabled row lights nothing, and reduced
  motion snaps. Never a hand-rolled sliding imitation; a plain per-row
  `colors.hover` fill with `motion.colorFade` is for lists that skip the glide.
- **Skip the glide** when a wrong click would hurt, when only some items are
  clickable, when items sit far apart in empty space, or when rows move while
  scrolling. Only click targets light up.

## Hover, press and focus

The StyleX mechanics (ranking, the gate pattern, the hit-area `::after`) are in
the stylex-authoring skill, "Hover, press and focus"
(https://github.com/celados/agents/blob/main/skills/stylex-authoring/SKILL.md
and its `references/interaction.md`). What Glaze adds:

- **Hover lives behind one query: `(hover: hover) and (pointer: fine)`.** Each
  recipe file declares it as a literal, `const canHover = '@media (hover:
  hover) and (pointer: fine)'`, and motion code uses the same string in
  `matchMedia`. Glaze exports no StyleX constant for it on purpose: an imported
  `defineConsts` query compiles to a `var(--hash)` placeholder that ranks +3000
  instead of `@media`'s +200 and skips the last-media-wins rewrite, so an app's
  override of a Glaze hover would lose. (`media.reduced` from `tokens.stylex`
  keeps that high rank deliberately: reduced motion beats every state.)
- **An ancestor's hover is gated too.** `stylex.when.ancestor(':hover')` (a
  child that reacts to its row or card) matches after a tap on touch exactly as
  `:hover` does, so its value takes the same gate: `[stylex.when.ancestor(':hover')]:
  { default: null, [canHover]: value }`. When the value already varies by a
  media query, nest that query inside the gate, `[canHover]: { default: value,
  [media.mobile]: other }`, not beside it. The `gated-hover` lint rule
  reports an ungated one.
- **A second breakpoint uses literal queries only.** `media.mobile` (`@media
  (max-width: 760px)`) is a `defineConsts` constant: it ranks +3000 and skips StyleX's
  last-media-wins rewrite, so beside a literal `@media` key it cannot be ordered
  (`media-siblings` reports the mix). For two breakpoints on one property write both as
  literals in cascade order, the later one winning: `max-width` widest first,
  `min-width` narrowest first:
  `width: { default: 640, '@media (max-width: 760px)': 480, '@media (max-width: 480px)': '100%' }`.
  `media.mobile` alone, or nested inside the hover gate, is fine.
- **Reveals split by need.** A control revealed on hover (card dismiss, row and
  sidebar actions, remove buttons, drag handles, tree chevrons) is always shown
  on touch and held back only where a pointer can hover. Emphasis (fills, stroke
  thickening, a scrollbar widening) stays at rest on touch, and a color change
  also shows on press. The binding never detects touch for this in JavaScript:
  CSS decides, so the server render is already right.
- **The focus ring is replaced, never removed.** Controls draw
  `0 0 0 1px brand.focusRing` (or the field ring) on `:focus-visible`, or a
  fluid focus overlay in lists; an `outline: 'none'` without one is a bug.
- **Touch targets are 44px.** Under a coarse pointer a control reaches 44px
  without moving its layout. `@celados/glaze/touch` exports the two forms Glaze
  itself composes: `touch.target` (an `::after` hit area outside the layout box,
  for buttons, checkboxes, switches, tab triggers; the host must be positioned)
  `touch.row` (`minHeight: 44` for stacked rows) and `touch.cell` (44px both
  ways for items packed edge to edge in a strip, such as tabs): neighbours with
  no gap cannot share an outside area, so those grow themselves. Compose them first so the control's own styles win:
  `stylex.attrs(touch.target, s.iconButton)`. Write your own `(pointer: coarse)`
  query only for something else (e.g. 16px field text). Style functions take them as
  extras: `badge().root(touch.target)` on a small link (`button()` already carries it).
  A component's `styles` prop still rejects it at the type level
  ([#324]): compose it on your own element.
- **The lint plugin enforces this.** `@celados/glaze/lint` is an ESLint/Oxlint
  JS plugin (`glaze-stylex`): `gated-hover`, `gated-press`, `media-siblings`
  and `focus-outline` for recipe files, `no-module-var-read` (a StyleX module reads no
  imported var outside `stylex.create`/`defineVars` calls: bundlers keep that declaration
  and pull the vars module into runtime JS; use a local function), `no-conflicting-attrs` for components
  (a `class` or `style` beside a `stylex.attrs()`/`props()` spread, which the
  upstream `@stylexjs/no-conflicting-props` misses), `no-raw-props-spread` (a JSX spread
  of a raw `stylex.props()`, whose `className` Solid writes as a plain attribute: spread
  `toSolid(stylex.props())` or `stylex.attrs()`). With `@celados/harness` 0.2 it is one
  preset: `harness(..., glaze({ files: ['src/**'] }))` (`import { glaze } from
  '@celados/glaze/lint'`; `exclude` narrows it). Otherwise add it to `jsPlugins` and
  enable the rules for the app's own StyleX with the shareable config, not a hand-written
  list: Oxlint / vite-plus cannot extend a plugin's config, so spread the plain object
  (`import { recommendedRules } from '@celados/glaze/lint'`, then `rules: { ...recommendedRules }`,
  every rule at `error`); ESLint flat config uses `glaze.configs.recommended` (default
  export's `configs`). New rules arrive through the config on upgrade. Narrow by path with
  `overrides` where a rule should not apply (stories, say).

## Weight and icon changes

- **Weight changes never move the layout.** Text that turns semibold on
  selection animates `fontVariationSettings` between `font.normal` and
  `font.semibold`, with an invisible copy at the heavier weight reserving the
  width (stack both in one grid cell). Glaze tabs, menus and sidebars do this.
- **Icon swaps crossfade in one cell** (copy → check, play → pause): both glyphs
  stay mounted in a fixed box and fade with a touch of blur and scale, the
  arriving one slower than the leaving one. Copy `ActionSwapIcon`
  ([`patterns/effects/action-swap`](https://github.com/celados/glaze/tree/main/patterns/effects/action-swap)) before writing one.

## Scrolling

- **Every region that can overflow is a `ScrollArea`.** Its thumb rests thin and
  faint and widens when reached for, and on touch-primary devices it steps aside
  for native scrolling and momentum. Do not restyle `::-webkit-scrollbar`; a
  page-level scroll stays the browser's own.

## Composition

Component API shapes (who owns content, style functions, native attributes) are in
[SKILL.md](../SKILL.md#shapes-of-the-api); customization stops at the knobs in
[Theming](#theming).

## Auditing an app

Use this when asked to review an app's UI against the system, or before
migrating a screen onto Glaze.

1. **Read the stack, every time.** Glaze version, the theme bundles spread on the
   document root (mode, gray, brand, shape, size, scaling), whether the font is
   loaded with its `opsz` face, and whether the app's own StyleX reads Glaze
   tokens. Read it fresh; a remembered stack drifts.
2. **Read the decisions.** Exceptions the team chose on purpose (a stillness, an
   off-tier timing, a declined glide) live where the project keeps intent
   (`AGENTS.md`, a design doc). Honor them and do not raise them again.
3. **Find the drift.** Typical signs, each a search away:
   - raw `fontSize`, `fontWeight`, `textTransform: 'uppercase'`, `letterSpacing`
     or an opacity on text, in the app's own styles;
   - hex or `rgb()` colors outside a product-token `defineVars`;
   - `ms` / `s` literals in transitions and animations;
   - `:hover` backgrounds on list rows, `::-webkit-scrollbar`, bare
     `overflow: auto` panels;
   - a `:hover` outside the hover gate, a control revealed only on hover with
     no touch fallback, `outline: 'none'` with no `:focus-visible` ring (the
     `@celados/glaze/lint` rules find these);
   - control or row heights other than the two ladder steps;
   - `styles` props reaching into a component's internals.
4. **Pick 2–5 changes by what users see.** Write each from the interface: which
   surface, how often people look at it, what gets better. The file and the fix
   are the footnote. Systems first (type, color roles, motion tiers, surfaces),
   then individual components.
5. **Prove each one.** Cite the `file:line` or a measurement, name the one rule
   it follows, and drop anything that does not hold up. Introducing a behavior
   the app never had (a glide, a new motion) is a question for the team, not a
   finding. "No changes" is a valid result.
