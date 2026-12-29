# UI SDK migration: conventions

How a styled component is built on a UI SDK primitive and Glaze's public layers. These are the
rules in force; the procedure for a batch (inputs, files, commands, review) is the skill
[`.agents/skills/glaze-build-batch`](../../.agents/skills/glaze-build-batch/SKILL.md), and the
layer shapes are [utilisation layer](utilisation-layer.md). **Glaze adopts UI SDK's model; it
never aligns with the Ark/Zag build.** [Decisions](decisions.md) are settled;
[pitfalls](pitfalls.md) are traps already paid for. The [component records](components) say how
each rule was found.

## 0. Per-component files; shared files are not a component's

Every registry is a directory of per-component files collected by a glob; nothing is registered
in a shared list:

| What                      | The component's own file                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| Props gate, codemod maps  | `docs/ui-sdk-migration/map/<name>.json` (`map.schema.json`)                                      |
| DOM contract              | `docs/ui-sdk-migration/dom-contract/<name>.json` (`dom-contract.schema.json`)                    |
| Conformance               | `tests/conformance/<name>.contract.ts`, ending in `runContract(...)`                             |
| Hydration                 | `tests/ssr/hydration/components/<name>.tsx` (fixture, `claim`) and `<name>.spec.ts`              |
| Server render             | `tests/ssr/components/<name>.test.tsx` (cases beyond every module's plain render)                |
| Pending controlled inputs | `stories/previews/pending-values/<name>.tsx` and `tests/storybook/pending-values/<name>.spec.ts` |
| Record                    | `docs/ui-sdk-migration/components/<name>.md`, ending in **Gaps**                                 |

A map file makes the component rebuilt: `scripts/lint-migration-registry.mjs` then requires each
file above, rejects a misnamed or orphan file in these directories, and fails when a map file
disappears. A requirement that does not apply is waived in the map file with a true reason,
`"exempt": { "<kind>": "<why>" }` (`seam`, `domContract`, `contract`, `hydration`,
`pendingValues`, `ssr`, `record`); a waiver for a file that exists fails.

**Generated, never hand-edited**: `tests/types/sdk-props.solid.ts`, `dom-contract.md`,
`skills/glaze/references/catalog.md`. `bun run migration:regen` rewrites them; on a merge
conflict take either side and regenerate. `bunx vp run lint` fails while one is stale.

**Shared, not a component's**: this file, decisions, pitfalls, `dom-shared.json`, the schemas, the
gates and their self-tests (`scripts/*`), the conformance runner (`tests/conformance/contract.ts`),
the probes' procedures and test helpers (`tests/transition-frames.ts`, `tests/animation-clock.ts`).
A batch does not edit them; what they should learn goes in the record's **Gaps**, one item each
with its evidence, and the dispatcher folds it in. Shared **data** a batch does update for its
own modules: `scripts/discovery-groups.json` (catalog purposes) and `scripts/verify-consumers.mjs`.

## 1. File layout

| Layer     | File                                                      | Rule                                                                                        |
| --------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Primitive | `src/primitives/<name>.ts`                                | Re-exports the UI SDK entry's parts, `create<Name>Controller` and types; adds nothing.      |
| Style     | `src/stylex/<name>.ts` over `src/styles/<name>.stylex.ts` | Part functions and style lists ([utilisation layer](utilisation-layer.md#style-functions)). |
| Styled    | `src/components/<name>.tsx`                               | UI SDK's "Composition" example with its part names, from the public layers only.            |
| Motion    | `src/motion/fluid/<name>.ts`                              | Only what CSS cannot do, with a one-line reason at the top.                                 |
| Stories   | `stories/fluid/<name>.stories.tsx`, `<name>-cases.tsx`    | One story per state; "Composed from the layers" for a behavior component.                   |
| Tests     | `tests/storybook/<name>.spec.ts`, the files of §0         | Behavior and UI SDK's contract.                                                             |

- The styled module re-exports `create<Name>Controller` and the state, reason and controller types
  from the primitive. No `RootProvider`, no `use<Name>`, no context hook.
- A UI SDK part without a Glaze design (Popover's Arrow) gets no styled part; apps take the
  primitive's.
- No Positioner, Portal, presence state, `keepMounted` for animation or attribute observer
  standing in for presence.
- Only `src/primitives/**` imports `@ui-sdk/*` in `src` (`lint-sdk-boundary.mjs`); a component
  imports only public layers (`lint-component-imports.mjs`). Patterns, stories and tests are
  consumers and may import `@ui-sdk/solid/*`.

## 2. Props typing and the gate

- A part's props are UI SDK's, verbatim: `ComponentProps<typeof Sdk.Part>`; with Glaze keys,
  `Omit<ComponentProps<typeof Sdk.Part<T>>, keyof Own | …withheld> & Own`, generic over upstream's
  type parameters. Own keys get JSDoc. No retyped key, no `href` / `as` / free-form slot.
- Every part with a look of its own takes `styles?: StyleArg`, handed to its part function
  (`d.title(props.styles)`), so an app never has to join a second StyleX result to it by `class`.
- Spread the rest verbatim onto the UI SDK part; UI SDK merges it (the app's handlers first, a
  `preventDefault()` skips the built-in one, the part's role and state win).
- Defaults Glaze sets (Popover's `sideOffset = 6`) are `props.x ?? default`, never a retyped key.
- **A controlled input goes straight through to the UI SDK root** (`open`, `checked`, `value`,
  `pressed`). UI SDK's roots take a pending value in a scope of their own (vercel-labs/ui#523,
  patched in the repack Glaze installs); the styled component never reads it in its own body,
  where a pending read would unwind to the app's component and rebuild it. That fails on the
  production build only; the pending-values pair (§0) runs there.
- **Look context.** A root may pass Glaze's appearance options (`variant`, `size`) to its parts by
  a context of its own (Tabs). It never mirrors UI SDK state (selection, open, focus,
  orientation): parts read that from UI SDK's attributes, ARIA and controller.
- **`map/<name>.json`**: every styled export (`props`, `propsType`, `own`, `withheld` with
  reasons, `generic` instantiations and calls), the `controller` (a list when the primitive
  exports several), and the rename maps (`parts`, `props`, `callbacks`, `attributes`, `hooks`) the
  downstream codemod reads. After `bun run migration:regen`, `bunx vp run typecheck` fails with
  `missing`, `retyped` (optionality and `null` count), `extra`, `own`, `withholds <key>`, a
  generic call that infers another type, or a controller that differs from UI SDK's. A generic
  export is also checked at its default type parameters: list one call with no inference source.
  Self-tests: `scripts/sdk-props-gate.test.mjs`. A styled export with no UI SDK part under it
  (Command's `CommandTabs`, `CommandFilters`, `CommandFooter`: rows Glaze adds around UI SDK's
  parts) goes under `glaze` with its `propsType` and a `reason`; the gate only checks it exists.

## 3. Native attributes and style forwarding

- The host is UI SDK's part (Switch: the `<button role="switch">`), never a Glaze wrapper: `id`,
  `data-*`, `aria-*`, `style`, `class`, handlers and `render` land there. A Glaze-only wrapper
  (Switch's `<label>` row) carries no `data-*` of its own.
- **One helper:** `withStyleX(() => style(...), props)` from `stylex/compose`, spread on the part
  with `class` and `style` omitted from the rest. Glaze's class first, the app's after; inline
  custom properties merged with the app's `style` by key, the app winning; function-of-state
  forms kept; `style` returned as an object, so what motion or UI SDK write inline stays. Never
  parse CSS text.
- A Glaze handler on the app's element: `chain(props.onX, glaze)`, and the Glaze handler checks
  `event.defaultPrevented`.
- **A host whose engine handles events on inner elements** (Slider: UI SDK handles pointer and
  keys on the track and thumbs): the app's handlers for the events the engine honours a cancel
  on run as **capture** listeners on the host, read at call time, removed on cleanup; listed on
  the root's JSDoc.
- Coverage: `tests/storybook/style-merge.spec.ts` and the SSR case in `tests/ssr/solid.test.tsx`.

## 4. CSS motion

- Enter and exit are CSS on `data-starting-style` / `data-ending-style` (popups) or transitions on
  UI SDK's state attributes. UI SDK owns presence. Reduced motion keeps opacity, drops movement.
- **Durations and curves come from the generated motion tokens only** (`motion.<tier>SpringDuration`,
  `…SpringEasing`, `motion.<tier>Exit`, `motion.colorFade`, `motion.loopDuration`, …;
  `scripts/generate-motion-tokens.mjs`). Never a literal or a private variable group;
  `motionTheme()` retunes a tier.
- A Fluid Functionalism timing with no token is a ratio of the nearest token of the same role
  (`calc(fastExit * 2 / 3)` for 40ms), commented with FF's value; never rounded to another token.
  A recurring value far from every token is a token request in Gaps.
- Popups reuse `src/styles/popup.stylex.ts`; scope the floating pose to
  `[data-presentation="popover"]` and leave a sheet's movement to UI SDK.
- Lightning CSS: never the `animation` shorthand beside `animation-timeline`; select right to left
  with an ancestor `[dir="rtl"]`, not `:dir()`.
- Hover behind `'@media (hover: hover) and (pointer: fine)'`, presses restated there. A dragged
  element sets `touch-action: none`.
- StyleX: `stylex.when.*` only inline in `stylex.create`; `:has(...)` as a plain pseudo string;
  token reads at module scope go through functions called inside `stylex.create`.

## 5. Content ownership per part

- **A region the app fills takes `children`**, a value or a function of state: Popover body,
  Dialog body, tab panel, accordion panel, tooltip content.
- **A row or trigger whose structure Glaze designs takes data props** (`label`, `icon`,
  `description`, `shortcut`) and withholds `children` ("row structure is Glaze's; free-form
  content uses the primitive"): menu item, select item, tab, segmented item.
- **A part with no content of its own withholds `children`**: Switch, the checkbox control,
  Slider; Glaze renders the inside, the label comes through `label`.
- A **wrapper part** whose only child is another styled part (`AccordionHeader`) keeps UI SDK's
  props verbatim, `children` included. A **decorative part** (`TabsIndicator`, a scroll thumb) may
  be rendered inside the part that owns its layout and not be exported.

Every withheld key is in `map/<name>.json` with its reason. **Accessibility output is part of
the design**: live announcements, accessible names (default ones included: "Previous page"), Tab
order and the keyboard map each have a test. A focusable scroll viewport is named by the
component that composes it, never an anonymous tab stop.

## 6. Layout-changing upstream props

Accepting UI SDK's props verbatim accepts what they do to layout. List the props on the page that
change layout or presentation (popups: `presentation`, `side` / `align`, `container`,
`keepMounted`, `openOnHover`, `modal`) and give each a styled answer with a test, or withhold it
with a reason (Popover: the sheet sized per `data-presentation`, the pose following `data-side` /
`data-align`).

## 7. DOM contract

- Styles, motion, components and tests select only on what [dom-contract.md](dom-contract.md)
  lists for the component that owns the file: `data-slot`, UI SDK's attributes and variables for
  its parts (`ui-sdk-dom.json`, extracted from UI SDK's docs), what Glaze saw UI SDK render beyond
  its docs (`observed`), what Glaze renders (`glaze`), and the test markers. No `data-state`,
  `data-scope` or `data-part`.
- **Vocabulary is per component.** A component owns its conventional files (`ownedPaths` in
  `scripts/dom-contract.mjs`) and those in its `files`, and may use the vocabulary of the
  components in its `composes`. A shared file (`popup.stylex.ts`) is in each owner's `files`.
- **Test markers** (`data-testid`, `data-probe`, `data-readout`, `data-key`, `data-ready`,
  `data-case`) are set by stories and tests only; the library never renders or styles them. An
  app's own `data-*` is forwarded and unrestricted.
- Write `dom-contract/<name>.json` and run `bun run migration:regen`; a new attribute is a public
  API change. `scripts/lint-dom-contract.mjs` checks every file.

## 8. Tests

- **Storybook spec**: open stories through a helper that fails on page errors and Solid
  diagnostics (Switch's `open()`); target by role and name; wait on motion, never on time
  (`waitSettled`, `waitGone`, `waitMidFlight` in `tests/storybook/popup-frames.ts`). Frame-shape
  assertions run at the 5× `tempo` global; keep one 1× check against the token.
- **Conformance contract**: keyboard, focus and ARIA scenarios as data, each with a `source` (APG
  section or UI SDK page), written from the pattern and UI SDK's docs. A popup contract sets
  `popup.content` and uses `settle`, `midFlight`, `sample`, `clickOutside`.
- **`checkPattern`** (`@ui-sdk/core/testing`) on every story whose semantics match an APG pattern;
  a popup's pattern story names where focus lands. A `known` problem is scoped to one rule, one UI
  SDK version and one story, with its issue link or the accepted deviation as the reason, and the
  documented behavior gets its own scenario. Never change the component to satisfy a checker
  defect.
- **Leaks** (production build): mount, interact, unmount, then `detachedElements(page,
  '[data-slot^="<name>"]')` (`tests/storybook/leaks.ts`) after `skipOnDevServer(page)`, with a
  positive control.
- **SSR and hydration**: the fixture's server HTML (closed, and open by default for a popup), the
  client claims the server nodes, no hydration warnings. A form control submits natively before
  hydration (`/?hold`) and after.
- **Forms, pointer, forced colors, RTL, reduced motion** where they apply: `FormData` and native
  submission, an outside `<label for>`, a disabling `<fieldset>`; mouse and touch drags and a
  `pointercancel`; system colors under `forcedColors: 'active'`; a `dir="rtl"` story; movement
  dropped under `reducedMotion: 'reduce'`.
- **Platforms**: `ControlOrMeta+<key>`, never a bare `Meta` or `Control`.
- **Timing is derived**: from `motionTokens()` plus a stated frame tolerance. "Lasts its token
  time" asserts the computed duration and both bounds of the measured time (canonical:
  `tests/storybook/tabs.spec.ts`, "settles within the moderate spring token").
- **State transitions, every frame**: `sampleTransitionFrames` with `expectMonotonicToward` /
  `expectNeverPasses` (`tests/transition-frames.ts`); through hydration, `sampleThroughHydration`.
  A short CSS animation is stepped (`holdAnimations` / `stepAnimation`,
  `tests/animation-clock.ts`), never caught by a lucky frame.
- **Playwright traps**: it will not click `aria-disabled="true"` (press from the keyboard, or
  `click({ force: true })` with the reason); a hidden region needs `includeHidden: true`; a bare
  `- listitem` in an aria snapshot matches an item with content.
- **Every claim fails when broken**: prove the target is not already in the expected state before
  acting; show a CSS change reaches the element; break each behavior claim once and see red. A
  role target with an empty name is rejected.
- **Look is judged against the design**, never against the old build: no pixel, size or timing
  comparison ([decisions](decisions.md)).

## 9. List components

For Menu, Combobox, Listbox and every composite with a named container (a tablist):

- **The list has an accessible name on every naming route**: the trigger's `aria-label`, an
  outside `<label for>`, a Field label, the component's own label part; one contract scenario per
  route. Where UI SDK leaves a route unnamed, that is a blocking defect: patch it in the repack
  ([backlog](backlog.md); Select's listbox, #527, is patched there), never in the styled layer.
- **Items as data**: the root takes UI SDK's `items` (it puts the chosen label in the server
  HTML); composed rows only where rows carry icons or extra styling.
- Reopening during the exit animation brings back the same list, focused; a list with a form
  input covers `required`, reset, a disabling `<fieldset>` and an outside label before hydration.
- **The sliding list highlight is deferred**: one shared list-highlight module for Select, Menu,
  Combobox and Listbox ([decisions](decisions.md#deferred-requirements)); no list builds its own.

## 10. Component classification

### Route tabs or navigation

Links that look like tabs are one of two things; decide per call site:

- **Route tabs**: the links switch a content region the page marks as the selected tab's
  `TabsPanel`. UI SDK's Route Tabs: `TabsTab` renders the link through `render`, `Tabs` takes a
  controlled `value` from the current path, no change handler navigates. A router link's
  `onClick` takes only an uncancelled, unmodified primary click and leaves the rest to the
  browser.
- **Site or page navigation** with no content region is not tabs: links in a `<nav aria-label>`,
  the current one `aria-current="page"`, or NavigationMenu. `map/<name>.json` marks it
  `kind: "manual"`.

**Activation**: automatic only when the selected content shows without a noticeable load. A
`variant` sets only the default `activation`; an app with async panels sets `activation="manual"`.
