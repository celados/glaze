# Pilot A: Switch on UI SDK

Branch `next-pilot/switch`, base `next` at `245d0b0e`. UI SDK `0.1.0-beta.1`, Solid
`2.0.0-rc.21`, Chrome for Testing (Playwright `channel: 'chromium'`). Implemented by Opus,
2026-11-13. This is the twin file for the Phase 1 controls.

> **A record.** The conventions to follow are [conventions.md](../conventions.md), merged from
> this pilot and the [Popover pilot](popover.md). Changed since, by the integration of both
> pilots: the thumb reads the generated `motion.moderateSpringDuration` /
> `moderateSpringEasing` (200ms, from `motionTokens()`), not hand-written 160ms values (B7
> done); `withStyleX` takes `stylex.props()` and no longer parses CSS text; the controller is in
> the shared props gate; a bare switch sets `touch-action: none`, and touch drag, pointer cancel,
> an outside `<label for>` and a disabling `<fieldset>` are tested.

## What was built

| Layer        | File                                                                                                                                                                                                                                                   | What it is                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seam         | `src/primitives/switch.ts`                                                                                                                                                                                                                             | Re-exports `Switch`, `SwitchThumb`, `createSwitchController` and the types. Adds nothing.                                                                                                     |
| Styled       | `src/components/switch.tsx`                                                                                                                                                                                                                            | UI SDK's `Switch` + `SwitchThumb`, in a `<label>` row when `label` is set; built from public layers only (lint: `scripts/lint-component-imports.mjs`).                                        |
| Style        | `src/stylex/switch.ts` (`@celados/glaze/stylex/switch`)                                                                                                                                                                                                | `switchStyle(options)` → `{ row, track, thumb, label }`, each `(...styles) => { class, style }`, and `switchStyleList`; the header comment is the structure its selectors assume.             |
| Raw styles   | `src/styles/switch.stylex.ts`                                                                                                                                                                                                                          | Every state is a selector on UI SDK's attributes and on `:hover` / `:active` / `:focus-visible`.                                                                                              |
| Motion (JS)  | `src/motion/fluid/switch.ts`                                                                                                                                                                                                                           | `createSwitchDrag()`: pointer handlers for the drag, the one thing CSS cannot do.                                                                                                             |
| Motion (CSS) | `src/styles/tokens.stylex.ts`                                                                                                                                                                                                                          | `motion.moderateSpringDuration` / `moderateSpringEasing`: the `moderate` spring as `linear()`.                                                                                                |
| Composition  | `src/stylex/compose.ts`                                                                                                                                                                                                                                | `withStyleX` (Glaze's StyleX class and style beside the app's) and `chain` (the app's handler, then Glaze's).                                                                                 |
| Stories      | `stories/fluid/switch.stories.tsx`, `switch-cases.tsx`, `switch-composed.tsx`                                                                                                                                                                          | FF Basic/Disabled/Fixture, plus Bare, ReadOnly, Form, Controller, Saving, Rtl, NativeProps, and "Composed from the layers" (primitives + stylex + motion only, through the package subpaths). |
| Tests        | `tests/storybook/switch.spec.ts`                                                                                                                                                                                                                       | Look, motion, drag, layering, forms, controller, leaks, Solid diagnostics per story.                                                                                                          |
| Conformance  | `tests/conformance/{contract,switch.contract,conformance.spec}.ts`                                                                                                                                                                                     | APG + UI SDK scenarios as data, a reusable runner, `checkPattern('switch')`.                                                                                                                  |
| Leak helper  | `tests/storybook/leaks.ts`                                                                                                                                                                                                                             | `detachedElements(page, selector)` over CDP, `skipOnDevServer(page)`.                                                                                                                         |
| Gates        | `scripts/generate-sdk-props-check.mjs`, `lint-sdk-boundary.mjs`, `lint-legacy-ledger.mjs`, `lint-dom-contract.mjs`, `generate-dom-contract.mjs` and their shared modules (`source-ast.mjs`, `legacy-ledger.mjs`, `dom-contract.mjs`, `ui-sdk-dom.mjs`) | Wired into `bun run lint`; the props gate's output is type-checked by `bun run typecheck`; self-tests in `scripts/{sdk-props-gate,migration-lints}.test.mjs` (`bun run test:stylex-vars`).    |
| Knowledge    | `docs/ui-sdk-migration/{map/switch.json,map.schema.json,dom-contract/switch.json,ui-sdk-dom.json,dom-contract.md,legacy-ledger.txt,pitfalls.md}`                                                                                                       | Rosetta entry and its schema, the DOM contract (data, UI SDK's extracted DOM, rendered table), the progress bar, the pitfalls.                                                                |

The anatomy is UI SDK's: `Switch` is a `<button role="switch">` (the track) containing
`SwitchThumb`; UI SDK renders its form input (`input[data-slot="switch-input"]`, `aria-hidden`)
after it. Glaze adds only a `<label>` row and a text `<span>` when `label` is set.

## Requirements from the old Switch

Read from `src/components/switch.tsx`, `src/styles/switch.stylex.ts`, `src/motion/fluid/switch.ts`,
the stories and `verification/fluid/semantics.ts`, `tests/storybook/{form-controls,root-provider-forms}.spec.ts`,
`tests/ssr/hydration`, `tests/motion-attach.spec.ts`, `tests/shape-sharp.spec.ts`.

| #   | Requirement                                                                                                  | State                | Notes                                                                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The whole labeled row toggles, its padding included                                                          | Met                  | A native `<label>` around the switch. Test: FF Basic.                                                                                                                                                                                                                                     |
| 2   | A bare track without a label, named by the app                                                               | Met                  | `ariaLabel` became the native `aria-label`; the bare switch is its own frame.                                                                                                                                                                                                             |
| 3   | `size`, `color`, `highContrast`, `styles`, `class`                                                           | Met                  | `styles` and `class` now apply to the switch (the host), not the row. `class` and `style` may be functions of `SwitchState`; a dynamic `styles` value's inline properties are forwarded beside the app's `style` (story DynamicStyles).                                                   |
| 4   | Track 34×20, thumb 16, 2px inset, `shape.round`, squared by the sharp shape                                  | Met                  | Geometry asserted to the pixel; `tests/shape-sharp.spec.ts` updated.                                                                                                                                                                                                                      |
| 5   | Track colors: accent off, 10% overlay-ink mix on hover; control-on, darker on hover; 80ms fade               | Met                  | Hover is CSS now (was written inline by JS).                                                                                                                                                                                                                                              |
| 6   | Label muted while off, foreground while on, 80ms fade                                                        | Met                  | `[data-checked] ~ span`.                                                                                                                                                                                                                                                                  |
| 7   | Thumb travel on the `moderate` spring (0.16 s, no bounce), interruptible                                     | Met, 2 caveats       | CSS transition with the spring sampled into `linear()`. **Dropped:** spring velocity carried through a reversal (CSS uses its reversing-shortening rule). **Changed:** a theme that retunes `motion.moderate` must also set the two new vars; the TS side used to derive them at runtime. |
| 8   | Hover pill (+2px), press stretch (+4px) and squash (−4px), checked grows inward                              | Met                  | Pure CSS: width/height on `:hover`/`:active` of the frame; `translate` in percent of the thumb keeps the outer edge pinned.                                                                                                                                                               |
| 9   | Hover only for a mouse                                                                                       | Met, approximated    | `@media (hover: hover) and (pointer: fine)` (Glaze's `canHover` lint). Was `pointerType === 'mouse'`; a mouse on a touch-first device no longer pills.                                                                                                                                    |
| 10  | Drag the thumb; 2px dead zone; release past the middle toggles once; same side snaps back; starts mid-spring | Met                  | `createSwitchDrag()`. The release click is swallowed in the capture phase.                                                                                                                                                                                                                |
| 11  | A drag release goes through the same path as a press, so a controlled owner can refuse                       | Met                  | The release clicks the switch. Test: Saving (`details.cancel()`).                                                                                                                                                                                                                         |
| 12  | Reduced motion keeps the size morph, drops the travel                                                        | Met                  | `transition-property: width, height`.                                                                                                                                                                                                                                                     |
| 13  | Disabled: 50% opacity, no pointer, never toggles                                                             | Met                  | Row: `:has(> [data-slot="switch"][data-disabled])`, so a disabling `<fieldset>` counts too.                                                                                                                                                                                               |
| 14  | Keyboard focus rings the track (2px background gap + 1px ring)                                               | Met                  | `:focus-visible` on the switch itself (was a JS-read `focusVisible`).                                                                                                                                                                                                                     |
| 15  | Native attributes and handlers reach the host, the app's first                                               | Met, host moved      | The host is now UI SDK's switch button, not the row.                                                                                                                                                                                                                                      |
| 16  | Behavior props verbatim with the behavior layer's types                                                      | Met                  | UI SDK's, enforced by the new props gate.                                                                                                                                                                                                                                                 |
| 17  | Drive and read the switch from outside (`SwitchRootProvider`, `useSwitch`)                                   | Replaced             | `controller={createSwitchController()}` plus `checked`/`onCheckedChange` to mirror state (plan §3 rule 4). Story: Controller.                                                                                                                                                             |
| 18  | `name`, `value`, `required`, `ids.hiddenInput`                                                               | Met except `ids`     | `ids` dropped: `id` names the switch; the input has no id. `value` is `string` only.                                                                                                                                                                                                      |
| 19  | Server render, hydration reuses the server nodes                                                             | Met                  | `tests/ssr/hydration` now asserts `role="switch"`, `aria-checked` and the form input in server HTML.                                                                                                                                                                                      |
| 20  | Unmount leaves no listener, animation or node behind                                                         | Met                  | Leak check on the production build: 0 detached nodes after 11 mounts.                                                                                                                                                                                                                     |
| 21  | Re-measure when the density theme changes size (ResizeObserver)                                              | Dropped as mechanism | CSS reads the size tokens directly; nothing to measure.                                                                                                                                                                                                                                   |
| new | Read-only (UI SDK): focusable, submitted, never changes, no drag                                             | Added                | Default cursor, drag never starts.                                                                                                                                                                                                                                                        |
| new | Right to left (UI SDK's styling guidance)                                                                    | Added                | The old switch ignored `dir`.                                                                                                                                                                                                                                                             |
| new | Forced colors: thumb and track apart on, off and disabled; a visible edge; a keyboard focus ring             | Added                | System colors under `@media (forced-colors: active)`, the ring and the edge as outlines (forced colors drop `box-shadow`).                                                                                                                                                                |
| new | A form submits before hydration; `form` joins a switch outside the form                                      | Added                | `tests/ssr/hydration`: native submission and `FormData` from server HTML, then hydrated.                                                                                                                                                                                                  |
| gap | Invalid inside a Field (`data-invalid`)                                                                      | Not styled           | Glaze's `Field` is still Ark; nothing sets it until Field is rebuilt.                                                                                                                                                                                                                     |

### The old motion attachment

`attachFluidSwitch(row)` (motion values for x, y, width and height, a `MutationObserver` on
`data-state`, a `ResizeObserver`, a predicted-state workaround and an inline track color) is
gone. Everything except the drag is CSS on UI SDK's attributes. The drag stays in JavaScript
because CSS cannot follow a pointer: `createSwitchDrag()` returns pointer handlers that the
component puts on its row (or, bare, chains after the app's on the switch). They read only
`data-slot`, `data-checked`, `data-disabled` and `data-readonly`, write an inline `translate`
only while dragging, and toggle by clicking the switch. Public API change:
`@celados/glaze/motion/switch` exports `createSwitchDrag` instead of `attachFluidSwitch`
(recorded in `map/switch.json` → `hooks`).

## Call sites updated

| File                                                                                          | Change                                                                                   |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `patterns/blocks/availability-scheduler/index.tsx`                                            | `onCheckedChange={enable}`, `aria-label`                                                 |
| `examples/studio/src/pages/inbox.tsx`                                                         | `onCheckedChange={setUnreadOnly}`                                                        |
| `examples/studio/src/settings-parts.tsx`                                                      | `(checked) => …`, `aria-label`                                                           |
| `examples/studio/src/task-dialogs.tsx`                                                        | `onCheckedChange={setMore}`                                                              |
| `stories/fluid/dialog-settings.tsx`                                                           | `aria-label`, setter                                                                     |
| `stories/fluid/sidebar-docs-extra.tsx`                                                        | `aria-label`, setter                                                                     |
| `stories/fluid/switch-docs.tsx`                                                               | setter                                                                                   |
| `stories/patterns/blocks/data-table.stories.tsx`                                              | setter                                                                                   |
| `stories/previews/gesture-input-previews.tsx`                                                 | setter                                                                                   |
| `stories/fluid/form-controls-cases.tsx`                                                       | `SwitchMachineProps` removed (now the Form story)                                        |
| `stories/fluid/root-provider-forms-cases.tsx`                                                 | `SwitchExternalMachine` removed (now the Controller story)                               |
| `tests/storybook/form-controls.spec.ts`, `root-provider-forms.spec.ts`                        | Switch cases moved to `switch.spec.ts`                                                   |
| `tests/ssr/hydration/{app,entry-client}.tsx`, `hydration.spec.ts`                             | new props, `data-slot`, ARIA assertions                                                  |
| `tests/shape-sharp.spec.ts`, `tests/motion-attach.spec.ts`, `verification/fluid/semantics.ts` | `data-fluid-switch-*` → `data-slot`, the switch is the track                             |
| `scripts/verify-start-consumer.mjs`, `verification/start/src/smoke.tsx`                       | the track is the `data-testid` switch, `aria-checked`                                    |
| `src/lint/stylex-interaction.js` (+ its test)                                                 | `Switch` left the `no-setter-callback` Ark list: `onCheckedChange={setX}` is now correct |
| `docs/storybook.md`                                                                           | "Testing against Glaze": the Switch advice                                               |

Unchanged and checked: `stories/foundations/{color,app-tokens}.stories.tsx`,
`stories/fluid/field-parts-cases.tsx` (`aria-label` was already native),
`stories/previews/{fluid-fixture,motion-attach-probe}.tsx`, `design/components/switch.tsx`
(pencil's own `checked` / `label`, no import of the styled API).

## Conventions (the checklist)

Layout and naming

- [ ] `src/primitives/<name>.ts` re-exports the UI SDK entry's parts, `create<Name>Controller` and
      types. Nothing else; only `src/primitives` and `src/primitives` import `@ui-sdk/*`.
- [ ] `src/components/<name>.tsx` builds from UI SDK's own example for the component (its
      docs page), with UI SDK's part names. Glaze-only wrappers (a `<label>` row) carry no
      `data-*` of their own.
- [ ] The styled module re-exports `create<Name>Controller` and the state/reason/controller types
      from the seam. No `RootProvider`, no `use<Name>`.

Props

- [ ] `export type <Name>Props = Omit<ComponentProps<typeof Sdk<Name>>, keyof <Name>Own | …withheld> & <Name>Own`.
      Own props get JSDoc; `render` passes through. Decide content ownership per part: Switch
      withholds `children` because Glaze renders the thumb; a part whose content is the app's
      keeps it ([pitfalls](../pitfalls.md#props-and-content)).
- [ ] Spread the rest verbatim onto the UI SDK part; UI SDK merges it (app handlers first,
      `preventDefault()` skips the built-in one, the part's role and state win).
- [ ] Glaze's styling: `{...withStyleX(() => stylex.attrs(...), props)}` on the part, with
      `class` and `style` omitted from the spread. It forwards StyleX's class _and_ its inline
      style (dynamic styles), keeps the app's `class` / `style` including their
      function-of-state forms, and returns `style` as an object.
- [ ] A Glaze handler on the same element as the app's: `chain(props.onX, glaze)`, and the Glaze
      handler checks `event.defaultPrevented`. On a Glaze wrapper around the part, bubbling
      already runs the app's first.
- [ ] Add the `map/switch.json` entry: every styled export of the module (`props`, `propsType`, `own`,
      `withheld` with non-empty reasons, `generic` instantiations and calls for a generic
      export), and the Rosetta maps. Run `bun scripts/generate-sdk-props-check.mjs` and
      `bun scripts/generate-machine-props-check.mjs`; an export leaves the old gate only once
      it is listed.

Styles and motion

- [ ] Select only on `data-slot`, UI SDK's state attributes, ARIA and pseudo-classes; add the
      component to `dom-contract/switch.json` (UI SDK page and parts; observed and Glaze rows) and run
      `bun scripts/generate-dom-contract.mjs`. Never hand-copy UI SDK's attributes.
- [ ] `stylex.when.*` only inline in `stylex.create`; no `!fn()` inside a `stylex.attrs()`
      condition (compile error "Unsupported expression: Identifier"; write `props.x === undefined && …`).
- [ ] Hover behind `'@media (hover: hover) and (pointer: fine)'`, presses restated in that branch.
- [ ] `:has(...)` as a plain pseudo string (not `when.descendant`); RTL as an ancestor
      `[dir="rtl"]` (never `:dir()`).
- [ ] Token reads in module scope go through functions called inside `stylex.create`.
- [ ] A spring CSS runs: the generated spring tokens (duration and `linear()` easing) from
      `scripts/generate-spring-easing.mjs`, produced by the theme-generation entry, so a theme
      that retunes the spring retunes them too. Until that generator is on `next`, Switch's
      hand-written `motion.moderateSpringDuration` / `moderateSpringEasing` stand (follow-up).
- [ ] Forced colors: system colors for every part that differs by color alone, outlines for
      edges and the focus ring; a Playwright test under `forcedColors: 'active'`.
- [ ] JavaScript motion only for what CSS cannot do, with a one-line reason at the top of the module.

Tests

- [ ] Stories: one per UI SDK documented state (`<name>-cases.tsx`), FF docs examples kept.
- [ ] `tests/conformance/<name>.contract.ts`: scenarios as data with a `source` (APG section or UI
      SDK docs line); `checkPattern` stories; register in `conformance.spec.ts`.
- [ ] `tests/storybook/<name>.spec.ts`: an `open()` that fails on page errors and Solid
      diagnostics; targets by role and name; geometry and computed style for the look.
- [ ] Leak check: mount, interact, unmount through `switchStory`, `detachedElements` on
      `[data-slot^="<name>"]`, `skipOnDevServer` first. `waitForFunction` predicates return booleans.
- [ ] SSR: add the component to `tests/ssr/hydration/app.tsx` and assert role/state in server HTML.
- [ ] Forms: native submission and `FormData` before hydration (`/?hold`) and after; checked,
      unchecked, disabled, read-only, an external `form` attribute, an external `<label>`, a
      disabling `<fieldset>`.
- [ ] Pointer: touch drag and a canceled pointer (`pointercancel`) where the component drags.
- [ ] Remove the component's lines from `legacy-ledger.txt` (the lint says which); never add one.
- [ ] Mutation pass: one break per behavior claim must fail a test.

Done means

- [ ] `bun run typecheck`, `bun run lint` (props gate fresh, `map/switch.json` valid and complete for
      the module, seam, ledger shrink-only, DOM contract fresh and clean),
      `bun run test:stylex-vars` (the gates' self-tests), `bun run skill:check` after
      `bun run skill:generate`, the component's Storybook specs and conformance on the dev
      server and the production build, `bun run test:ssr`, `bun run test:ssr:hydration`.
- [ ] The ledger diff reviewed: only removed lines (or renames).

## Verification

All commands run in this worktree. The Storybook runs used a dev server (`storybook dev`, for
Solid diagnostics) and the production build served through `.storybook/wrangler.jsonc` (what
CI runs).

| Command                                                                                                                                                                                                 | Exit | Result                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------------------- |
| `bun run typecheck`                                                                                                                                                                                     | 0    | 5/5 programs                                                    |
| `bun run lint`                                                                                                                                                                                          | 0    | seam clean; ledger 174 coupled (114 import); DOM contract clean |
| `bun run test:stylex-vars`                                                                                                                                                                              | 0    | 113 tests (incl. the new CSS spring check)                      |
| Playwright, production build: `switch.spec`, `conformance`, `shape-sharp`, `motion-attach`, `fluid.spec`, `availability-scheduler`, `field-parts`, `form-controls`, `root-provider-forms`, `data-table` | 0    | 199 passed (leak tests ran)                                     |
| Playwright, dev server: `tests/storybook/switch.spec.ts tests/conformance`                                                                                                                              | 0    | 23 passed, 2 skipped (leak tests skip on dev by design)         |
| Flake check, production build: `tests/storybook/switch.spec.ts tests/conformance --repeat-each 3`                                                                                                       | 0    | 75 passed                                                       |
| `bun run test:ssr:hydration`                                                                                                                                                                            | 0    | 1 passed                                                        |
| `bun run test:ssr`                                                                                                                                                                                      | 1    | 197/198; the failure is pre-existing on `next` (below)          |
| `GLAZE_SWEEP=full GLAZE_SWEEP_ONLY=… test:diagnostics` (every story that renders a Switch)                                                                                                              | 0    | 82 stories, 0 findings                                          |

`test:ssr`'s one failure, `patterns/blocks/knockout-wheel (solidjs/solid#4241)`, fails identically
on a clean checkout of `245d0b0e`: it asserts a Solid compiler error that rc.21 no longer throws,
and its comment says to drop the entry then. Not touched here.

Mutations (each applied, run, restored; 28 of 28 turned a test red):

| Claim                                                                                           | Break                                                   | Caught by                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| role is switch                                                                                  | `render` to a `role="checkbox"` button                  | conformance, `checkPattern`                      |
| Space toggles                                                                                   | swallow Space on keydown                                | conformance                                      |
| form value submits                                                                              | force `value="broken"`                                  | spec: form                                       |
| the label names and toggles the switch                                                          | label text outside the `<label>`                        | conformance: clicking                            |
| drag release toggles                                                                            | no click on release                                     | spec: drag                                       |
| a drag toggles once                                                                             | do not swallow the release click                        | spec: drag                                       |
| read-only/disabled never drag                                                                   | drop the guard                                          | spec: read-only (mid-drag travel)                |
| the app's `preventDefault()` stops the drag                                                     | `chain` runs Glaze first                                | spec: native props (bare)                        |
| native attributes and handlers reach the switch                                                 | omit `id`, `onKeyDown`                                  | spec: native props                               |
| `controller` reaches UI SDK                                                                     | omit `controller`                                       | spec: controller                                 |
| thumb travels when on                                                                           | drop the checked `translate`                            | spec: geometry                                   |
| hover pill / press outranks pill                                                                | drop each rule                                          | spec: hover                                      |
| RTL travel                                                                                      | drop the RTL rule                                       | spec: RTL                                        |
| reduced motion drops travel                                                                     | drop the media rule                                     | spec: reduced motion                             |
| disabled row fades                                                                              | drop the opacity rule                                   | spec: FF Disabled                                |
| focus ring on keyboard focus                                                                    | ring on `:hover` instead                                | spec: focus ring                                 |
| label lights up when on                                                                         | drop the sibling rule                                   | spec: FF Basic                                   |
| server and client render the same                                                               | label text differs on the server                        | `test:ssr:hydration`                             |
| no leak on unmount                                                                              | module-level array keeps every thumb (production build) | spec: unmounting (132 detached)                  |
| props gate: every key / upstream types                                                          | omit `controller`; retype `value`                       | typecheck: `missing controller`, `retyped value` |
| seam, ledger (new importer, stale line), DOM contract, stale generated gate, machine-props skip | one break each                                          | the matching lint, exit 1                        |

## Time

| Part                                                                         | Wall clock (CST) |
| ---------------------------------------------------------------------------- | ---------------- |
| Setup, reading the plan, UI SDK docs and the old Switch                      | 11:28–11:37      |
| Part 1: seam, component, styles, drag, stories, call sites                   | 11:37–11:52      |
| Part 2: map/switch.json, props gate, three lints, ledger, fallow             | 11:52–12:02      |
| Tests: conformance runner and contract, spec, leak helper; harness debugging | 12:02–12:22      |
| Verification runs (builds, SSR, sweep)                                       | 12:22–12:28      |
| Mutation pass                                                                | 12:28–12:35      |
| Docs, commits, PR                                                            | 12:35–12:50      |

About 1h20m for an S component plus the shared harness. The harness is reusable; the next S
component should cost the component rows only.

## Surprises and what UI SDK made harder

- **`checkPattern('switch')` ignores `aria-readonly`.** It demands that Space change any
  switch. Reproduced twice on Glaze's read-only switch and twice on plain markup
  (`<button role="switch" aria-checked="true" aria-readonly="true">`), so it is the checker,
  not Glaze or UI SDK's Switch, whose docs say Space leaves a read-only switch. The contract
  runs `checkPattern` on the read-only story with a known problem scoped to that rule, UI SDK
  0.1.0-beta.1 and that story, and covers read-only with its own scenario. Draft issue:
  [upstream/checkpattern-readonly-switch.issue.md](../upstream/checkpattern-readonly-switch.issue.md).
- **Vite pre-bundling duplicated UI SDK's kernel.** Loading `@ui-sdk/core/testing` in the
  Storybook preview made Vite optimize it with its own copy of core; every part then threw
  `Cannot read properties of undefined (reading 'writes')`. Fixed by excluding `@ui-sdk/*` from
  `optimizeDeps` in `.storybook/vite.config.ts`. Apps that pre-bundle UI SDK hit the same.
- **The leak check needs the production build.** The dev server keeps every unmounted story's
  DOM alive (even the Button story's). On the production build, UI SDK's raw Switch and Glaze's
  release everything. The first "leak" was my harness: a `waitForFunction` predicate that
  returned the element kept a JSHandle (heap snapshot: `(Global handles) → DevTools console`).
- **Lightning CSS lowers `:dir(rtl)` to a `:lang(...)` list** under Glaze's targets, so a
  `dir="rtl"` attribute never matches. Worked around with an ancestor `[dir="rtl"]`.
- **StyleX:** `stylex.when.*` assigned to a module constant survives to runtime and throws;
  `!fn() && s.x` inside `stylex.attrs()` fails to compile with "Unsupported expression: Identifier".
- **Glaze's own lint shipped an Ark assumption:** `no-setter-callback` listed `Switch`, so the
  now-correct `onCheckedChange={setX}` was an error. Every rebuilt component has to leave that
  list.
- **The ledger as specified did not hold:** 57 files that never import the old layer still
  name `data-state` / `data-scope` / `data-part` (styles, motion, specs of other components).
  So the ledger lists files coupled by import _or_ by DOM. After review, "by DOM" means Zag's
  vocabulary anywhere, and under `src/styles`, `src/motion`, `src/components` and `tests`,
  anything the DOM contract does not list: 131 more files (unrebuilt components' styles,
  motion and specs read attributes like `data-highlighted` or `--reference-width`). The
  ledger is 307 files, 116 of which import the old layer.
- UI SDK's Switch puts its form input _after_ the button, as a sibling. It is in no docs table;
  the DOM contract lists it as observed.

## Settled after review

Triaged by the planner on 2026-11-13 and recorded in [decisions](../decisions.md#settled):

1. The `checkPattern` read-only gap goes upstream with the plain-markup reproduction; the draft
   is [upstream/checkpattern-readonly-switch.issue.md](../upstream/checkpattern-readonly-switch.issue.md).
2. `src/vite.js` is not changed for `:dir()`; styles use an ancestor `[dir="rtl"]`.
3. The spring's CSS values come from the generated spring tokens of PR 351
   (`scripts/generate-spring-easing.mjs`). **Deferred:** that generator is not on `next` yet;
   Switch keeps its two hand-written values until it lands (follow-up).
4. Patterns, stories, tests and examples may import `@ui-sdk/solid/*` directly; the seam rule
   binds `src/**` only.
5. [pitfalls.md](../pitfalls.md) exists, seeded from this report and its review.
6. `scripts/affected-e2e.mjs` learning the seam is deferred.
7. The two CSS approximations (velocity on reversal, mouse-only hover) are accepted.
8. The ledger's widened definition is accepted, and the host is the switch button.

## Review fixes (PR 353)

Each fix has a regression test that fails on the reviewed head (8f2564c2) and passes now.

| Finding | Fix                                                                                                                                                                                                                                                           | Regression test (fails before)                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| B1      | `map/switch.json` validated against `map.schema.json` (ajv); a withheld key needs a non-empty reason; an entry must cover every styled export and `*Props` alias the module really exports (parsed); an export leaves the machine-props gate only when listed | `scripts/sdk-props-gate.test.mjs`: schema, coverage, `coveredExports`                                                     |
| B2      | `own` keys listed per export; `extra <key>` / `own <key>` in the gate; the `*Props` alias gated too; generic exports compared at each instantiation and through call-site inference (`exactly<T>()`) on a `Pick<T>` fixture                                   | `sdk-props-gate.test.mjs`: extra key, lost generic (`retyped value`, `inferred another type`)                             |
| B3      | Imports collected with oxc-parser (`scripts/source-ast.mjs`): every form, `.d.ts` included; `package.json` `imports` and tsconfig `paths` may not map to `@ui-sdk/*`                                                                                          | `scripts/migration-lints.test.mjs`: boundary cases (old script: exit 0 on type-only, `require`, `.d.ts`)                  |
| B4      | Same collector; `../headless` as a directory root counts; shrink-only against the merge base with `origin/next` (renames by `git diff --find-renames`); stale check and counts kept                                                                           | `migration-lints.test.mjs`: ledger cases (old script: exit 0 on `export * from '../headless'` and `import type … '#zag'`) |
| B5      | `dom-contract/switch.json` + `ui-sdk-dom.json` (extracted from UI SDK's docs), `dom-contract.md` generated (`--check`); the lint parses sources, checks attributes, slots and popup variables                                                                 | `migration-lints.test.mjs`: DOM cases (old script: exit 0 on `[data-invented]`, exit 1 on a comment)                      |
| B6      | `withStyleX` in `compose.ts`; Switch forwards StyleX `style`                                                                                                                                                                                                  | `switch.spec.ts` "a dynamic styles value …" (before: width `0px`)                                                         |
| B7      | Deferred: the generator is not on `next`                                                                                                                                                                                                                      | —                                                                                                                         |
| S1      | Seam rule on `src/**`; consumers may import `@ui-sdk/solid/*`                                                                                                                                                                                                 | `migration-lints.test.mjs`: a pattern importing UI SDK passes                                                             |
| S2      | Forced-colors system colors and outlines                                                                                                                                                                                                                      | `switch.spec.ts` "in forced colors" (both fail before)                                                                    |
| S3      | Runner: setup steps, presence, ARIA snapshot, typing, ltr/rtl, `checkPattern` after setup, scoped known problems                                                                                                                                              | `tests/conformance/runner.spec.ts` (bare UI SDK Popover)                                                                  |
| S4      | Gate self-tests wired into `test:stylex-vars`                                                                                                                                                                                                                 | the two suites above                                                                                                      |
| S6      | Hydration-held form, native submission and `FormData`                                                                                                                                                                                                         | `hydration.spec.ts` "a switch form submits natively …"                                                                    |

### Verification of the review fixes

Run on the review head merged with `origin/next` (38207e40), 2026-11-13.

| Command                                                                                                                                                                                                                                       | Exit | Result                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------- |
| `bun run typecheck`                                                                                                                                                                                                                           | 0    | 5/5 programs                                                            |
| `bun run lint`                                                                                                                                                                                                                                | 0    | seam clean; ledger 307 (116 import); DOM contract fresh and clean       |
| `bun run skill:generate && bun run skill:check`                                                                                                                                                                                               | 0    | 78 modules                                                              |
| `bun run test:stylex-vars` (includes `sdk-props-gate.test.mjs`, `migration-lints.test.mjs`)                                                                                                                                                   | 0    | 144 tests                                                               |
| Playwright, dev server: `tests/storybook/switch.spec.ts tests/conformance`                                                                                                                                                                    | 0    | 37 passed, 2 skipped (leak checks, by design)                           |
| `bun run storybook:build`, then Playwright on the production build: `switch.spec`, `conformance`, `shape-sharp`, `motion-attach`, `fluid.spec`, `availability-scheduler`, `field-parts`, `form-controls`, `root-provider-forms`, `data-table` | 0    | 213 passed, leak checks included                                        |
| `GLAZE_SWEEP_ONLY='fluid-switch\|probes--conformance-popover' bun run test:diagnostics`                                                                                                                                                       | 0    | 12 stories, 0 findings                                                  |
| `bun run test:ssr`                                                                                                                                                                                                                            | 0    | 198/198 (next dropped the knockout-wheel case)                          |
| `bun run test:ssr:hydration`                                                                                                                                                                                                                  | 0    | 2 passed (server nodes reused; form submits before and after hydration) |
