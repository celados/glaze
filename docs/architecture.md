---
type: Context
title: Glaze architecture and design boundaries
status: active
description: Glaze's four public layers over UI SDK and StyleX, library and patterns, and which sources govern changes.
---

# Product and sources

Glaze is a design and motion library, browsed in Storybook. Its foundation follows
[Fluid Functionalism](fluid-sync.md): FF owns the design decisions (tokens, type scale,
weights, tones, motion tiers, component looks), and Glaze implements them on
[UI SDK](https://github.com/vercel-labs/ui) and StyleX, adopting upstream design changes at each sync even when visuals move. Glaze extends
FF with components of its own and decides only what FF does not cover. The beUI-derived
work is a hard fork: its pinned revisions document origins and do not constrain later
decisions. Preserve required license notices and provenance in the repository.
Storybook (https://ui.celados.com) presents Glaze's own components.

Read [provenance](provenance.md) for original files and licenses. The executable component
map lives in `stories/**/*.stories.tsx` (paths in
this document are repository-relative). API and dependency facts belong in source and
`package.json`; [README](../README.md#downstream-package-contract) owns consumer setup.

# Ownership

Behavior is UI SDK's (`@ui-sdk/solid`). Glaze adopts
its model: part names, props, state attributes and presence are UI SDK's
([AGENTS.md](../AGENTS.md#the-principle-on-next)).

| Layer            | Responsibility and reason                                                                                                                                                                                                                                                                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles`     | StyleX recipes, tokens, themes and keyframes: the static visual decisions. `tokens.stylex.ts`/`themes.stylex.ts` are the foundation every recipe reads. Not exported directly.                                                                                                                                                                                          |
| `src/primitives` | UI SDK re-exported, one module per entry, plus Glaze's own primitives (`control-frame`, `icon`, `chart`). The only files in `src/` that import `@ui-sdk/*` or `@tanstack/charts`; no StyleX, styles or motion.                                                                                                                                                          |
| `src/stylex`     | Each component's style functions, one per part, over `src/styles`; returns spreadable `{ class, style }`. The structure its selectors assume is documented in the module.                                                                                                                                                                                               |
| `src/motion`     | Framework-neutral JavaScript motion: `create<Name>()` returns handlers, `attach<Name>(el)` returns its cleanup. Never owns presence; state motion is CSS in the style functions. `src/motion/chart/` stays internal to the chart kit.                                                                                                                                   |
| `src/charts`     | Declarative chart composition kit over `primitives/chart`: `@celados/glaze/charts/kit` (shared table, scales, formatters, theme, `PlotOverlay`) and `@celados/glaze/charts/<family>` (one entry per family exporting its shell with `overlay?: (chart: <Family>ChartState) => JSX.Element`, table helper and types). All other files under `src/charts/` stay internal. |
| `src/components` | Pre-bound components: a primitive (or chart family shell) composed with its style functions and motion, from the public layers alone (no private glue). Styled chart components take data props only; custom overlays belong to the chart kit shells.                                                                                                                   |
| `patterns`       | Copy-in source, not package exports: blocks, screens, effects and the agent kit ([library and patterns](#library-and-patterns)).                                                                                                                                                                                                                                        |
| `stories`        | Every component state as a story, the e2e targets ([storybook](storybook.md)).                                                                                                                                                                                                                                                                                          |

A UI SDK defect that blocks is patched in the repack, never in Glaze; a minor one is a line in
the [backlog](ui-sdk-migration/backlog.md). Data loading, persistence and application workflows
remain consumer-owned.

# Library and patterns

Glaze splits by how an app reuses the code, not by where it came from:

- **Library** (`src/`, published as `@celados/glaze`): the atomic components and every layer
  they are built from that an app may use on its own: primitives, style functions, motion
  (`@celados/glaze/motion/<name>`, `springs`), tokens and icons. Glaze keeps it consistent and
  stable; apps import it.
- **Patterns** (`patterns/`, not published): compositions and one-off pieces an app copies
  and adapts: `blocks/` (product compositions), `screens/` (whole pages), `effects/`
  (expressive controls and motion effects) and `agents/` (one kit of chat and agent
  interfaces); `shared/` holds helpers several patterns use. Glaze promises no stability:
  a copied pattern belongs to the app, and a fix flows back by hand when it matters.

The boundary is one-way and linted (`scripts/lint-patterns-boundary.mjs`): `src/` never
imports `patterns/`, `stories/` or `verification/`, and a pattern imports the library only
through `@celados/glaze/*`, so it compiles unchanged once copied. Patterns import each other
relatively; copying one means copying the patterns and `shared/` helpers it imports. A
dependency only patterns use (`lenis`, `@pierre/highlights`, `@paper-design/shaders`, …) is a
devDependency here and the app's own dependency once copied; upstream notices sit in the
pattern's folder. Storybook shows patterns under `Patterns/*` (stories in `stories/patterns/`)
and runs them through the same e2e and SSR gates as the library. Every pattern has a story:
`scripts/lint-patterns-stories.mjs` fails when a module of `patterns/{agents,blocks,effects,screens}/`
is not reached from any `stories/**/*.stories.tsx`.

Public paths are flat: there is one framework, so no `solid/` segment.

| Path                           | Role                                                                              | Package export    |
| ------------------------------ | --------------------------------------------------------------------------------- | ----------------- |
| `src/components/<slug>`        | Component: UI SDK's name, or the Fluid Functionalism / chart name                 | `<slug>`          |
| `src/primitives/<name>`        | UI SDK's entry of that name re-exported, or Glaze's own primitive (`chart`, …)    | `primitives/*`    |
| `src/stylex/<name>`            | A component's style functions, and `compose`                                      | `stylex/*`        |
| `src/motion/fluid/<name>`      | FF motion: `attach<Name>` / `create<Name>`; only the listed modules are exported  | `motion/<name>`   |
| `src/charts/kit.ts`            | Chart kit helpers: table, scales, gradients, formatters, theme and `PlotOverlay`  | `charts/kit`      |
| `src/charts/<family>/index.ts` | Chart family shell (`overlay` render prop), table helper and `<Family>ChartState` | `charts/<family>` |
| `src/chart.css`                | Unlayered chart stylesheet driven by `--chart-*` / `--gc-*` tokens                | `chart.css`       |

# Foundation, extension and theme layers

Glaze is a foundation layer plus an extension layer. The foundation —
tokens, themes and the base controls — follows [Fluid Functionalism](fluid-port.md): FF's
token model, defaults and interaction quality are the reference. The beUI-derived components are the extension layer; they read the
same tokens and own no theme of their own.

- **Tokens.** `src/styles/tokens.stylex.ts` holds one `defineVars` group per themable
  dimension (`colors`, `brand`, `surfaces`, `shadows`, `layer`, `shape`, `size`, `font`,
  `motion`) and `fixed` constants for the colors that must not follow a theme. A recipe
  never writes a value a theme may want to change; a literal that stays is a deliberate
  local constant (a radius equal to half its box, art colors, display numerals).
- **Themes.** The stock themes override one group per export, one module per group
  (`themes.stylex.ts` modes, `elevation`, `shapes`, `sizes`, `brand-roles`, and one generated
  module per brand and gray), because StyleX emits every theme of each module an app's
  graph reaches; `theme-catalog.ts` gathers them all for pickers only. Mode, brand,
  shape, density and surface scope are separate groups, so any combination composes on
  one element; two themes of the same group on one element have no defined order. FF's
  React contexts (shape, size, surface level) are themes here, applied to a region or
  pinned by a component prop, so portals and SSR need no JS context. Values JS needs at
  animation time are read from computed variables (`src/motion/fluid/springs.ts`).
- **Brand.** Brand colors are their own group layered over the neutrals, light/dark pairs.
  The former beUI palettes are brand themes; the neutrals are FF's.
- **Extension colors.** Extension components and patterns read the
  foundation tokens directly, chosen by use: a solid emphasis fill or selection is the ink
  (`colors.foreground` on `colors.background`, hover at 90% as FF Button), a brand highlight
  or drop target `brand.accent`, a switch-like on state `brand.controlOn`, hover and pressed
  tints `colors.hover` / `colors.active`, a soft filled control `colors.tint`, a focus ring
  `brand.focusRing`, status `danger/success/warning/info` roles. Art colors that must
  not follow a theme (shaders, metallic or brand art) are named constants in
  their recipe. The Phase 1 `legacyColors` alias was removed in Phase 3 of #30.
- **Codemod.** `scripts/codemod-tokens.mjs` moved recipes onto the tokens and reports every
  nearest-token mapping (a visual change) and every kept literal with its reason. Re-run it
  after porting a recipe; it is idempotent.

# Visual and compilation contract

StyleX source is the authoring API; generated CSS is an application build output.
Style functions spread `stylex.props()` under Solid's names (`toSolid`: `class` and an object `style`). The StyleX plugin precedes the Solid compiler;
the reset layer precedes generated layers. Dynamic animation values may write DOM styles,
while static recipes remain in StyleX. Border Beam retains its upstream per-instance CSS
paint engine (typed animated properties, gradient masks and bloom); reconstructing it as
static recipes changed the effect. Only its wrapper and consumer surfaces use StyleX.
See [the retained source boundary](provenance.md#librariesdev-visual-effects). See [official references](provenance.md#framework-and-build-references).

Native controls reuse Glaze tokens, control density, focus treatment and restrained motion.
UI SDK establishes semantics; its unstyled examples are not the visual quality bar. Fluid
Functionalism is the visual and motion reference for foundation controls; the pinned shadcn
references establish baseline navigation and floating-surface transitions; existing beUI
patterns provide the extension layer's motion vocabulary. Keep normal previews useful; state-probing
controls belong in the explicit `controls` fixture mode.

## Plain CSS utilities

Component recipes are StyleX. StyleX styles one element from its own props, so it cannot
express container-to-descendant rules (`.container > :nth-child(n)`, a view timeline over
sections, a skeleton inside whichever container wraps it). Page- or section-level utilities
that act across components are therefore plain CSS over Glaze tokens, shipped as a CSS export,
the deliberate exception to "all visual recipes are StyleX". Reveal (`reveal.css`) is the first.
Such a file is generated from typed data, drift-checked in `lint`, and unlayered: layer order
follows first declaration, which a consumer's load order decides, while an unlayered opt-in
class wins over component recipes by construction. It stays free of fonts and assets like
`reset.css`.

# Lifecycle constraints

The owned ref factory in `src/components/motion.tsx` defers attachment until descendants exist
and cancels stale work. Attachment runs untracked in Solid's unowned effect apply phase,
where controller callbacks can write state. A conditional compiled prop getter can create
a memo every time it is read: sampling it once during setup does not make later direct
reads safe. Derive controller inputs in component-owned memos and pass their accessors or
sampled option objects to attachments, including reads forwarded through context. Keep
callbacks that write state in the unowned apply phase; never restore an owner around an
entire attachment. Cleanup runs in the effect lifecycle. Attachments release their
listeners, observers and animations.
Measure layout independently of animated transforms; preserve spring velocity on reversal.

Modal display snapshots are only qualified for the existing display-content cases. They do
not preserve live form/media state. Exiting visuals must be inert while current DOM owns
semantics. New behavior classes require their own proof, not an assumption based on similar
appearance. See [maintenance checks](contributing.md).

## Teardown writes

The qualified signals runtime (since RC16) includes the upstream
[cleanup boundary fix](https://github.com/solidjs/solid/pull/4168) for
[solidjs/solid#4165](https://github.com/solidjs/solid/issues/4165).
Cleanup preserves the ambient owner/context while allowing lifecycle writes, so deleting a
keyed list row needs no live-machine microtask deferral or consumer signals patch.
Teardown still follows one product rule:

- **The styled layer does not call application callbacks in teardown.** Internal
  state a component releases in teardown (a registry of rows, actions, badges or triggers
  a parent counts; a highlight a motion controller clears when its element detaches)
  may retain `{ ownedWrite: true }` where registration also writes from an owned setup scope.
  This is separate from the disposal bug. Teardown never calls a user callback
  (`onValueChange`, `onOpenChange`): that writes app state. Timers and listeners are cleared.
