---
type: Playbook
title: Porting a Fluid Functionalism component to Glaze
status: active # active | superseded
description: >
  Work order for moving one Fluid Functionalism (FF) component onto the Glaze
  foundation tokens as a Solid binding. FF is the design baseline, not
  a verification target: acceptance is semantic e2e plus a person's review of
  the stories.
when: >
  Before porting, re-porting or reviewing any FF component.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Inputs

- Upstream: the pinned revision in [`verification/fluid/upstream.json`](../verification/fluid/upstream.json);
  sync rules in [fluid-sync](fluid-sync.md). Port the `registry/radix/*` file;
  read the Base UI twin only for behavior hints. Shared pieces live in
  `registry/default/{lib,hooks}` — read every one the component imports.
- FF's own rules are part of the spec: `motion-guidelines.md` (tiers, exits,
  icon swaps, ghost-span weight, fluid hover, reduced motion) and
  `component-documentation-guidelines.md` (ghost span).
- Glaze rules: [architecture](architecture.md),
  [storybook](storybook.md), the `stylex-authoring-celados` skill (project-installed) and the global `solid2-celados` skill.
- Reference implementations from the spike: Button, Switch, Dropdown in
  `src/components/{button,switch,menu}.tsx`, motion in
  `src/motion/fluid/`, styles in `src/styles/{button,switch,dropdown}.stylex.ts`.

# Layering

| Concern                       | Lives in                                          | Rule                                                                                                                                                |
| ----------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tokens and themes             | `src/styles/tokens.stylex.ts`, `themes.stylex.ts` | Every tunable value is a variable; modes/densities/shapes are `createTheme`.                                                                        |
| Static visuals                | `src/styles/<name>.stylex.ts`                     | One recipe module per component.                                                                                                                    |
| Motion, gestures, measurement | `src/motion/fluid/<name>.ts`                      | Framework-neutral DOM attachment returning cleanup; reads state from DOM data attributes (`data-state`, `data-fluid-*`) instead of framework hooks. |
| Behavior and ARIA             | `src/headless`                                    | Radix/Base UI become Ark/Zag. Never re-implement a machine.                                                                                         |
| Bindings                      | `src/components/<name>.tsx`                       | Thin: render parts, pass state to the attachment, expose Glaze API (`styles`, function-form `render`).                                              |

Keep as much of the component as possible in the attachment: the Dropdown's
fluid hover, merge/split and popup choreography are one `attachFluidMenu`.

# Tailwind → StyleX

| FF (Tailwind v4)                                           | Glaze                                                                                                                                              | Note                                                                  |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `bg-surface-N`, `shadow-surface-N`                         | `surfaces.surfaceN`, `shadows.shadowN`                                                                                                             | Raised popups use `layer.popover` (see context → vars).               |
| `bg-hover`, `bg-active`, `--tint`                          | `colors.hover/active/tint/tintHover`                                                                                                               |                                                                       |
| `text-foreground`, `text-muted-foreground`                 | `colors.foreground/mutedForeground`                                                                                                                |                                                                       |
| `rgb(var(--overlay) / a)`                                  | `` `rgb(${colors.overlay} / a)` ``                                                                                                                 | Overlay stays an RGB triplet.                                         |
| `h-9`/`h-7`, `text-[13px]`, `px-*`, `gap-*` from size maps | `size.*`                                                                                                                                           | Never branch on a size prop in a recipe; pin with the theme.          |
| `rounded-lg` etc. from `shapeMap`                          | `shape.*`                                                                                                                                          | Menus use `menuItem/menuContainer` (FF hard-codes rounded there).     |
| `rounded-full`                                             | `'calc(infinity * 1px)'`                                                                                                                           | Not 9999px: Skia rasterizes the cap joins differently.                |
| `transition-colors duration-80`                            | property list `color, background-color, border-color, outline-color, text-decoration-color, fill, stroke`, `80ms`, `cubic-bezier(0.4, 0, 0.2, 1)`  | Tailwind's default ease, not `ease`.                                  |
| `focus-visible:ring-1 ring-[--focus-ring]`                 | `boxShadow: '0 0 0 1px ' + brand.focusRing`                                                                                                        | `ring-offset-2` adds `0 0 0 2px background` first.                    |
| `group-hover:*` on a child                                 | a private `defineVars` set on the root with `:hover/:active`, read by the child; or `stylex.when.ancestor(':hover', marker)` with a `defineMarker` | Prefer vars when one element owns several states (Button `--btn-bg`). |
| `[text-box:trim-both_cap_alphabetic]`                      | `textBoxTrim: 'trim-both'`, `textBoxEdge: 'cap alphabetic'`                                                                                        |                                                                       |
| `shadow-sm`                                                | `'0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)'`                                                                                  | Tailwind adds four transparent ring layers; they paint nothing.       |
| `cva` variants, `cn()`                                     | `stylex.create` namespaces composed in one `attrs/props` call                                                                                      | Later wins; consumer `styles` last.                                   |

Tailwind preflight is part of the FF look. Glaze consumers do not load it, so
the recipe must state what preflight provided: `svg { display: block }` (an
inline SVG adds a 24px line box to an icon cell), button resets (padding,
border, background, `font: inherit`), `line-height: 1.5`, and the
`fontFamily: font.sans` that FF inherits from `body`. Portaled parts set
font and color themselves.

# Typography

FF owns the type scale (`registry/default/lib/type-scale.ts`); Glaze follows it, including where
it removed something. Six roles, each a size with its own line box, whole pixels so a padded row
lands on the control ladder: display 28/34, title 16/22, subtitle 14/20, body 13/20, caption
12/16, micro 11/14 (compact steps 24/30, 15/20, 13/18, 12/18, 11/14, 10/12). Glaze names FF's
`micro` `footnote` (`size.footnote`, `size.footnoteLine`) and adds `heading` (20/28) and `micro`
(10/12) below it. A text part sets `fontSize` and the matching `size.*Line` together; never a
ratio such as `lineHeight: 1.5`, which only a root that sets no size may keep (preflight).
`glaze-repo/type-pair` (`tooling/lint/glaze-repo.js`, on `src/styles` and `src/stylex`; not published) enforces it: a `fontSize: size.<role>`
with no `lineHeight` in the same style inherits the root's 1.5 (13px on a 19.5px line where FF's
body is 13/20).

Weights are `font.normal`, `font.semibold` and `font.bold` (display only). There is no medium:
labels and values are normal, titles and selected items semibold. Glaze-only components extend the
rule by analogy. Text that FF dimmed with an alpha is solid: a role that needs less contrast uses
`mutedForeground`, not a mix. Editable fields are 16px on coarse pointers (`fieldTouchClass`),
which changes the size only.

# Disabled

Every control has a disabled state, on FF Button's convention (`disabled:opacity-50
disabled:pointer-events-none`): the control's root dims to 50% and takes no pointer input,
every focusable part leaves the tab order, and the state is native `disabled` where the
element has one and `aria-disabled="true"` (plus `data-disabled`) where it does not. The root
dims once: parts inside a disabled root do not dim again. No `not-allowed` cursor (pointer
events are off). FF components without a disabled state get it as a Glaze addition.

# Context → variables

FF resolves shape, size and surface level through React context. Glaze makes
each a variable group and each value a theme, so a region, a single component
and a portal all switch with one class and no JS context:

- `ShapeProvider` → `themes.rounded/pill`; `SizeProvider` →
  `themes.default/compact`; `.dark` → `themes.dark`. A `size`/`shape`
  prop applies the same theme on the component root (`sizeThemes`).
- Values JS needs (switch metrics, menu radius for animated corners, spring
  tiers) are read from the computed variable at gesture/animation start with
  `resolvePx`/`resolveSpring` (`src/motion/fluid/springs.ts`), never duplicated
  as JS branches on a prop.
- `Elevated`/`SurfaceProvider` → `layer` roles re-pointed by
  `surfaceScope[n]`: a dialog applies its scope and a menu inside it lands
  one step higher, as in FF.
- Popups render under `<body>`: themes for a page belong on the document root
  (the fixtures add them to `<html>`), or the portal container must carry them.
- Icons stay component props (FF `IconComponent`); the icon contract is
  `size`, `strokeWidth`, `class`/`className`, with stroke attributes on the
  `<svg>`. Sigil 0.5 emits the stroke attributes on the root `<svg>` (and accepts
  `strokeWidth`), so Sigil icons satisfy the contract unchanged and the hover
  stroke cue works.

# Motion

- Keep FF's transition objects byte-for-byte (`{ type: 'spring', duration,
  bounce }`, exits as tweens, per-value overrides such as `opacity: { duration:
  0.08 }`). Glaze's `motion` and FF's `framer-motion` share the generators; both
  pinned versions zero inherited velocity for duration springs, so an
  interruption restarts from the current value with zero velocity on both sides.
- Reproduce `motion` component semantics in the attachment: animate a value only
  when its target changed (an unchanged target keeps its spring); `initial` →
  explicit keyframes `[from, to]`; `initial={false}` → write without animating;
  `AnimatePresence` → keep exiting elements until their exit finishes and
  resurrect a key that returns before then (`createSelectionLayer`).
- Replay the render sequence when FF's choreography spans React commits
  (merge/split: render → layout effect → passive effect) — the intermediate
  commits are visible as instant jumps that set where the next spring starts.
- When a gesture changes state through the behavior layer, predict the result
  for the motion target (the Switch drag release) instead of waiting for the
  state to arrive a microtask later; otherwise the spring retargets mid-flight.
- Fluid hover lights only the item under the pointer (FF default since 19145f9). Empty space
  (padding, a gap, the unfilled end of a grid row) puts the highlight out, and the next item lit
  fades in fresh instead of sliding. Nested items: the innermost one holding the pointer lights.
  A gap click lands nowhere. An item that cannot take the click (`isItemDisabled`) is skipped
  like FF does. `nearest: true` opts into the old rule (`pickNearest` in
  `src/motion/fluid/fluid-hover.ts`, a recorded difference from FF's hook): the item under the
  pointer wins in both dimensions whatever the axis (FF compares only the axis coordinate),
  an item the pointer rests on that cannot take the click lights nothing, where FF skips it
  and lights its nearest neighbour; otherwise FF's nearest-center rule, and `gapClick` routes
  a gap click to the lit item. `axis` and `gapClick` apply only with `nearest`.
  Rows that are registered but off screen (a collapsed sidebar sub-tree) are
  `isItemHidden`, ignored as if unregistered. Every consumer whose rows can be disabled
  passes `isItemDisabled`, including those FF gives no disabled row (tabs, segment group,
  accordion, input group).
- Reduced motion: drop travel (x/y/scale), keep fades and size morphs, as
  FF's `MotionConfig reducedMotion="user"` does.
- Place positioned popups like Radix: `strategy: 'fixed'`, a 2D translate and no
  isolation on the positioner. Zag's default (absolute, `translate3d`, isolated
  group) composites the translucent shadow 1-2 quanta differently.

# Behavior layer (Radix → Ark)

- Map roles one to one (Radix `RadioItem` → Ark radio option item with group
  value, `CheckboxItem` → checkbox option, `Switch.Root` → Ark Switch with
  `role="switch"` on the hidden input). Selection callbacks go through Ark's
  root `onSelect`.
- Ark keeps focus on the menu content with `aria-activedescendant`; FF/Radix
  moves DOM focus to rows. Drive the visual highlight from Ark's
  `highlightedValue` (keyboard) and the fluid hover pick (pointer); ignore a
  cleared highlight, which only means the pointer is in a gap.
- Known behavior differences are acceptable when Ark is the more correct one;
  record them (below) rather than patching Ark.

# Scenarios and stories

1. Add the scenario to [`verification/fluid/fixture-data.ts`](../verification/fluid/fixture-data.ts)
   (framework-free).
2. Render it in the Solid fixture (`stories/previews/fluid-fixture*.tsx`, case id
   `fluid-<name>`, rendered by `FluidStage`). Fixed geometry: fixed stage, region at
   (40, 40) with 24px padding, `data-ready` after mount. Every visual state is a `mode`
   of the case.
3. Add a story per state: `stories/fluid/<name>.stories.tsx`, one
   `export const <State> = fluidStory('fluid-<name>', '<mode>')` each
   ([storybook](storybook.md)). The story is the review surface and its URL is the
   state's stable address.
4. Semantics: extend [`verification/fluid/semantics.ts`](../verification/fluid/semantics.ts)
   (roles, names, keyboard, focus return, form state, unmount cleanup); it runs
   as `tests/fluid.spec.ts` (on the stories through `fluidStoryUrl`).

FF is the design baseline, not a verification target. Porting drift proved rare, so
nothing runs the port against FF's reference build, and the reference app, the Storybook
Compare mode and the pixel tools were removed (2026-10-07; Git history has them). The
pinned source in [`upstream.json`](../verification/fluid/upstream.json) is still what you
read to port.

# Acceptance gate

- Review the component's stories in Storybook (`bun run storybook`) in light and dark,
  rounded and pill, default and compact, exercised by hand (hover, press, focus by
  keyboard, drag, open and close, the motion). The reviewer is a person; a difference
  they see from the intended design is fixed or recorded below with its cause.
- Semantic e2e green, typecheck, lint, `skill:check`, `test:stylex-vars`, build, `storybook:build`.
- Differences that remain are listed in the PR with their cause.
- The pixel results recorded in the per-component files below were measured against
  the retired reference; the pitfalls below are those runs' findings.

# Pitfalls

| Symptom                                                 | Cause                                                                     | Fix                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Popup edges off by 1-2 quanta everywhere                | Zag positioner: absolute + translate3d + isolation                        | Fixed strategy, 2D translate, `isolation: auto`                         |
| Icon glyphs 2-4px high in rows                          | Missing preflight `svg { display: block }`                                | Set `display: block` on glyph SVGs                                      |
| Capsule caps differ by a few pixels                     | `9999px` vs Tailwind `calc(infinity * 1px)`                               | Use the same expression                                                 |
| StyleX build error "Referenced constant is not defined" | A same-scope arrow inside `stylex.attrs()` is inlined by the compiler     | Inline member reads (`props.x`)                                         |
| Headless Solid root ignores classes                     | `class` array on an Ark Solid root                                        | Join to a string                                                        |
| Drag release springs to the wrong side, then corrects   | Behavior-layer state arrives after the release handler                    | Predict the toggled state for the motion target                         |
| An attachment never runs; no error                      | `ref={cond ? attach : undefined}` is not called as a ref by Solid         | Pass `ref={attach}` and decide inside the attachment                    |
| A layer's geometry lags more than FF's, or skips frames | `animate(el, v, { duration: 0 })` per frame is replaced before it renders | Write instant values on the next animation frame (`createMotionValues`) |

# Recorded differences by component

Each component's additions and recorded differences live in its own file under
[`docs/fluid-port/`](fluid-port/), so parallel ports do not edit one file. A new port adds
`docs/fluid-port/<component>.md` (one file per Ark slot) and a line to this list; this file
keeps only the rules that apply to every port.

| Component                                                                        | Record                                                               |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Button, Switch, Menu (dropdown)                                                  | [button-switch-menu](fluid-port/button-switch-menu.md)               |
| Select, Combobox                                                                 | [select-combobox](fluid-port/select-combobox.md)                     |
| Accordion                                                                        | [accordion](fluid-port/accordion.md)                                 |
| Slider                                                                           | [slider](fluid-port/slider.md)                                       |
| Dialog, Drawer, Scroll area                                                      | [dialog-drawer-scroll-area](fluid-port/dialog-drawer-scroll-area.md) |
| Checkbox/Radio lists, Tabs, Tooltip                                              | [lists-tabs-tooltip](fluid-port/lists-tabs-tooltip.md)               |
| Badge, Banner, Card, Input copy, Input group                                     | [badge-banner-card-input](fluid-port/badge-banner-card-input.md)     |
| Table, Sidebar, Nav menu, Carousel dots, File thumbnail                          | [table-sidebar-nav-menu](fluid-port/table-sidebar-nav-menu.md)       |
| Command menu                                                                     | [command-menu](fluid-port/command-menu.md)                           |
| Menu search                                                                      | [menu-search](fluid-port/menu-search.md)                             |
| Color picker                                                                     | [color-picker](fluid-port/color-picker.md)                           |
| Segment group, Toggle, Toggle group, Collapsible, Steps, Toast                   | [controls](fluid-port/controls.md)                                   |
| Context menu (MenuContextTrigger)                                                | [menu-context](fluid-port/menu-context.md)                           |
| Menu rows: shortcuts, destructive tone, checkbox and radio (wave 2)              | [menu-rows](fluid-port/menu-rows.md)                                 |
| Popover                                                                          | [popover](fluid-port/popover.md)                                     |
| Tooltip anchoring                                                                | [tooltip-anchoring](fluid-port/tooltip-anchoring.md)                 |
| Spinner                                                                          | [spinner](fluid-port/spinner.md)                                     |
| Thinking indicator                                                               | [thinking-indicator](fluid-port/thinking-indicator.md)               |
| Thinking steps                                                                   | [thinking-steps](fluid-port/thinking-steps.md)                       |
| Input message, Chat message                                                      | [input-message](fluid-port/input-message.md)                         |
| Ask user questions                                                               | [ask-user-questions](fluid-port/ask-user-questions.md)               |
| Field, Checkbox, Pin input, Clipboard (reorg wave 1)                             | [forms](fluid-port/forms.md)                                         |
| Progress, Avatar, Hover card, Tree view (reorg wave 2)                           | [display](fluid-port/display.md)                                     |
| Number input, Password input, Tags input, Date input, Date picker (reorg wave 2) | [inputs](fluid-port/inputs.md)                                       |
| Rating group, Angle slider, Editable, Fieldset (reorg wave 3)                    | [inputs-misc](fluid-port/inputs-misc.md)                             |
| Navigation menu, Pagination, Tour (reorg wave 3)                                 | [navigation](fluid-port/navigation.md)                               |
| Table of contents (Toc)                                                          | [toc](fluid-port/toc.md)                                             |
| Carousel, File upload, Listbox, Marquee (reorg wave 3)                           | [collections](fluid-port/collections.md)                             |
