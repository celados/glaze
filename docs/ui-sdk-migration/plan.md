# Migrating Glaze's behavior layer from Ark/Zag to UI SDK

> **Status 2026-11-14: paused; the procedure below is history.** The principle (§0), the layer
> rules and the decisions stand. The per-component procedure (one task, pull request, CI wait
> and review per component), the phases and the estimates do not: they made the work slow and
> are not to be followed. The next round works in batches by kind, locally, with one review per
> pattern ([review router](../review-router.md)), after the Ark/Zag remains are deleted
> ([AGENTS.md](../../AGENTS.md)).

## 0. Principle

Glaze adopts UI SDK's model, it does not port to it. Nothing is written to match how the
Ark/Zag layer worked. What carries over is experience: the visual design (tokens, style
functions, Fluid Functionalism), motion values, accessibility lessons, the layer boundaries
and the test scenarios users care about. What does not carry over is mechanism: part names
and anatomy, prop shapes, presence, positioners, virtual focus, state attributes, the
machine gates, and any compatibility layer between the two. When the old way and UI SDK's
way differ, UI SDK's way is the answer unless a measurement says it is wrong, and then the
fix goes upstream.

Consequences used throughout this plan:

- A styled component is rebuilt from UI SDK's own example for that component, not from the
  old Glaze file. The old file is read for its design, not copied for its structure.
- Part names and anatomy are UI SDK's (`MenuSubTrigger`, no `Positioner`).
- Animation that CSS can express is CSS on `data-starting-style` and `data-ending-style`,
  as UI SDK documents. JavaScript motion is for what CSS cannot do.
- The two systems never coexist in a release and are never bridged. `next` ships when every
  component it contains is on UI SDK.
- Tests are rewritten against UI SDK's contract. No dual-backend helpers.

## 1. Why

Measured on Solid `2.0.0-rc.21`, Chrome for Testing 156, same fixture on both sides, CSR and
SSR+hydrate (harness: `tests/conformance` once Phase 0 ports it; raw runs are in the session
scratchpad):

| Component              | Result                 | Evidence                                                                                                                                            |
| ---------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Menu                   | ui-sdk better          | Glaze: ArrowLeft out of a submenu drops focus to `body` and the keyboard dies (bug). Tab does not close. Escape in a submenu closes the whole tree. |
| Select                 | ui-sdk slightly better | Glaze: Tab while open is swallowed.                                                                                                                 |
| Popover                | ui-sdk slightly better | Glaze: `aria-describedby` never emitted (`use-popover.ts:35` probes `:description`, Zag writes `:desc`).                                            |
| Combobox, Dialog, Tabs | tie                    |                                                                                                                                                     |

Verified bugs: Glaze 2, ui-sdk 0. Incremental size per component is equal. The Solid
delegated-event leak ui-sdk documents is gone from rc.19 on (verified rc.14 leaks, rc.19 and
rc.21 do not).

Structural reasons:

- Glaze carries `src/headless` (951 files, 22.8k LOC), the `@celados/zag` repack, a machine
  scheduler, `holdProps`, `machineKeys`, pending-props and a defect ledger
  (`docs/solid-headless/history.md`) only because Ark has no Solid 2 adapter. ui-sdk ships a
  Solid 2 adapter upstream.
- ui-sdk is layered for composition: behaviors → primitives → adapters. Components Zag will
  never ship can be built from the same behaviors instead of from scratch.
- Popups use the native top layer; content mounts only while open; server HTML is 2–3× smaller
  for Select, Combobox and Tabs.

## 2. Facts that shape the plan

Full report: [capability map](../studies/ui-sdk/capability-map.md).

**Glaze**

- 46 styled files render Ark parts (305 JSX sites). Coupling markers: `MachineProps` in 34
  files, 29 exported `*RootProvider`, 28 exported `use*` hooks, raw `api().get*Props()` in 23
  files, `details` callbacks in 23, `positioning` in 13, presence keys in 19.
- Style and motion select on Zag attributes: 299 `[data-…]` selectors in 75 files, 23 of them
  `[data-state]`. `motion/fluid/popup.ts` plays exit tweens by watching `data-state` with a
  MutationObserver while Ark presence holds the node.
- Tests: 412 Storybook tests. About 94% of assertions are semantic (role, keyboard, focus,
  ARIA, computed style); about 5% read Zag attributes. `tests/headless/**` (6.6k LOC) is
  written against Ark and Zag internals and does not survive.
- Gap: 31 headless components have a direct ui-sdk equivalent, 7 are renamed, and 6 with a
  styled consumer have none: angle-slider, clipboard, editable, marquee, toc, tour. Weak
  matches: fieldset, toggle-group, steps.

**ui-sdk** (`0.1.0-beta.1`, published 2026-11-12, Apache-2.0)

- Props are `x` / `defaultX` / `onXChange(next, details)`; single values are `T | null`;
  `render(props, state)` is the only element override (same rule as Glaze's).
- No `use<Component>()` hooks and no RootProvider. Outside access is
  `create<Name>Controller()` passed as `controller`; reads are not reactive.
- State is boolean attributes (`data-open`, `data-checked`, `data-highlighted`,
  `data-starting-style`, `data-ending-style`); there is no `data-state`. Every part carries
  `data-slot="<component>-<slot>"`.
- Placement is flat props on Content (`side`, `align`, `sideOffset`, `anchor`); no Positioner.
- **Presence belongs to core.** Exit waits on `getAnimations({ subtree: true })` plus a CSS
  duration timeout. There is no `present`, `unmountOnExit` or `onExitComplete`. `keepMounted`
  keeps content in the DOM for animation libraries.
- Churn: 446 commits in 19 days, one repo-wide `refactor!` (#217), a `data-slot` rename
  (#381) three days before the beta. Versions are lockstep across packages.
- Harness worth copying: expert triad (`expert.md`, `knowledge.md`, `decisions.md`), "twin
  file" porting skill, `checkPattern` (APG conformance as code), `check-code.mjs` custom
  rules with a suppressions ledger, `affected-specs`, `test-slot.sh`, leak specs.

**Astryx** (meta/astryx, React design system) has no headless layer and no upstream swap, so
it is not a model for the layering. Its transferable ideas are harness ideas: `data-*` as
public API, behavior contracts written once as data, codemod-first with a verifier,
generate/check pairs, baselined lint ledgers, measuring the agent harness itself.

## 3. Target architecture

```
L0 tokens            src/styles tokens (StyleX vars)                      unchanged
L1 style functions   src/styles/*                                         selectors retargeted
L2 motion            src/motion/fluid/*                                   reads the DOM contract only
L3 behavior          @ui-sdk/core + @ui-sdk/solid  (external, exact pin)
                     src/primitives/<name>.ts      re-export seam, one per component
                     src/primitives/<name>  Glaze primitives on core behaviors (the gaps)
L4 styled atoms      src/components/*
L5 patterns          patterns/*  (import the library through @celados/glaze/*)
```

Rules, each enforced by a lint or type gate:

1. Only `src/primitives/**` and `src/primitives/**` import `@ui-sdk/*`. The seam re-exports parts and
   types and adds nothing. It is where an upstream rename is absorbed once.
2. L2 motion imports no behavior code and owns no mounting. Enter and exit are CSS on
   `data-starting-style` / `data-ending-style` wherever CSS can express them; what remains in
   JavaScript reads attributes named in the DOM contract (§5.2).
3. A styled component takes the ui-sdk root's and part's props verbatim.
   Same rule, new upstream: every key with ui-sdk's type, Glaze's data and style props layered
   on top, presence and keys listed with a reason withheld.
4. Outside access is the upstream `controller`. Glaze re-exports `create<Name>Controller`. No
   `RootProvider`, no `use<Root>`.
5. Free-form content: consumers import `@ui-sdk/solid/*` directly. `@celados/glaze/headless/*`
   is removed.
6. `src/primitives/*` follow ui-sdk's own authoring rules (`definePrimitive`, `createParts`,
   role on the slot, `checkPattern` where a pattern exists), so they can be offered upstream.

## 4. Decisions (2026-11-13)

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | The public API breaks to ui-sdk shapes, with codemods. No Ark compatibility shim: it would keep both vocabularies alive and double the type gate.                                                                                                                                                                                                                                |
| D2  | `@celados/glaze/headless/*` and `headless/zag` are removed.                                                                                                                                                                                                                                                                                                                      |
| D3  | A gap component is rebuilt only if something consumes it. Rebuilt: clipboard, toc, marquee, steps, toggle-group (used by apps) and fieldset (used by Glaze's own field-frame and password-input). **Planned, not built:** tour, editable, angle-slider; no downstream project imports them. They leave the `next` line and come back as `src/primitives/*` when a consumer asks. |
| D4  | `main` takes critical fixes only during the migration.                                                                                                                                                                                                                                                                                                                           |
| D5  | Releases are `1.0.0-next.N` on dist-tag `next`, from a long-lived `next` branch. Consumers pin exact versions, so nobody moves by accident.                                                                                                                                                                                                                                      |

Headless-only components with no styled consumer (floating-panel, json-tree-view, qr-code,
signature-pad, timer, swap, frame, format, highlight, download-trigger) go with D2 and are
not rebuilt.

## 5. Phase 0: harness first

Nothing is rebuilt in bulk until these exist. Everything lands on `next`. The pilots built most of
it (state below, 2026-11-13); [conventions.md](conventions.md) says how a component uses it.

### 5.1 Knowledge

- `docs/ui-sdk-migration/map/<component>.json` — the Rosetta table, machine-readable, one file
  per component. Per component:
  ui-sdk entry, part map (`Menu.TriggerItem` → `MenuSubTrigger`), prop map with a kind
  (`same`, `renamed`, `reshaped`, `dropped`, `new`), callback map
  (`onOpenChange(details)` → `onOpenChange(open, details)`), attribute map
  (`[data-state="open"]` → `[data-open]`), withheld keys with reasons. The codemod, the lint
  rules, the props gates and the review manual all read this directory.
- `docs/ui-sdk-migration/decisions.md` — Settled / Known and open / Revisit, dated. Reviewers
  never re-raise a Settled item. Copied from ui-sdk's expert triad.
- `docs/ui-sdk-migration/pitfalls.md` — ui-sdk's pitfalls that reach a styled layer, plus ours
  as the spikes find them.
- `docs/ui-sdk-migration/conventions.md` — how a styled component is rebuilt, merged from the
  four pilots (`components/*.md` are the per-component records).
- **Exists:** `map/` (Switch, Popover, Tabs, Select) with its per-file schema `map.schema.json`,
  `decisions.md`, `pitfalls.md`, `conventions.md`, `upgrade.md`, upstream drafts in `upstream/`,
  one record per component in `components/` (template `components/_card.md`).
- Install the upstream skill (`npx skills add vercel-labs/ui --skill ui-sdk`) and point
  agents at `node_modules/@ui-sdk/solid/docs/llms.txt`.

### 5.2 DOM contract

`docs/ui-sdk-migration/dom-contract.md`, generated and checked: per styled component, every
part with its `data-slot`, state attributes and CSS variables (from ui-sdk's generated
tables) plus Glaze's own marks. Style functions, motion and tests may select only on what it
lists. A new attribute is a public API change.

**Exists:** Glaze's side in `dom-contract/<component>.json` (schema `dom-contract.schema.json`;
test markers and the harness's files in `dom-shared.json`), UI SDK's extracted tables in
`ui-sdk-dom.json` (`scripts/ui-sdk-dom.mjs`), the table rendered by
`scripts/generate-dom-contract.mjs` (Switch, Popover, Tabs, Select). Vocabulary is per component:
a file may select only on what its owning components (and those they compose) list.

### 5.3 Tests

Tests are rewritten with each component on `next`, against UI SDK's contract. The existing
412 Storybook tests are the source of scenarios, not code to keep passing unchanged.

- Kept as written: assertions on what a user or assistive technology observes (role, name,
  ARIA state, keyboard result, focus on a real element, computed style, layout).
- Rewritten: assertions on mechanism. `data-state` becomes the ARIA state where one exists,
  else UI SDK's boolean attribute. "The menu container has focus" becomes "the first item has
  focus". Positioner measurements move to the content element.
- Dropped: behavior that was a Zag convention and that UI SDK does differently on purpose
  (Escape in a submenu closing the whole tree, Tab swallowed in an open list).
- `tests/conformance/<component>.contract.ts`: keyboard, focus and ARIA scenarios as data,
  written from the APG pattern and UI SDK's documented behavior, plus `checkPattern` wherever a
  pattern exists. They are not recorded from the old implementation.
- Per component: a leak check (mount, interact, unmount, `queryObjects` for detached roots),
  the SSR hydration tests, and empty Solid dev diagnostics in every story.
- `tests/headless/**` is deleted with the layer it tests.

**Exists:** the shared runner `tests/conformance/contract.ts` (controls and popups, scoped
`checkPattern` known problems, the popup wait, several checked roots per story); one
self-running contract per component (`tests/conformance/<name>.contract.ts`, collected by
Playwright); the runner's own test `runner.spec.ts`; the leak helper `tests/storybook/leaks.ts`;
motion phase waits and frame sampling `tests/storybook/popup-frames.ts`; the hydration app
`tests/ssr/hydration/` with one fixture and spec per component (`components/<name>.{tsx,spec.ts}`,
form submission before hydration with `/?hold`); per-component server-render cases
(`tests/ssr/components/`) and pending-values cases (`stories/previews/pending-values/`,
`tests/storybook/pending-values/`).

### 5.4 Lint and gates (`next`)

- `lint-sdk-boundary`: rule 1 of §3.
- `lint-legacy-ledger`: a checked-in list of files that still import `src/headless` or
  `@celados/zag`. It may only shrink. This is the progress bar.
- `lint-dom-contract`: no `[data-state]`, `data-scope` or `data-part` in a rebuilt file or its tests;
  selectors must be in the DOM contract of the components owning the file.
- `generate-sdk-props-check.mjs` replaces `generate-machine-props-check.mjs`: a styled export
  must accept every key of the ui-sdk props type from `map/<component>.json`, minus withheld keys.
- `generate-native-props-check.mjs` stays; its "Ark Root has no DOM" exemptions are rewritten.
- `affected-e2e.mjs` learns the seam so a change to one `src/primitives/<name>.ts` selects that
  component's stories.

**Exists, in `bun run lint`:** `scripts/lint-sdk-boundary.mjs`; `scripts/lint-legacy-ledger.mjs`
with `legacy-ledger.txt` (also counting files that select on DOM their owners' contract does not
list; 298 files after the per-component vocabulary); `scripts/lint-dom-contract.mjs` (per-component
vocabulary); `scripts/generate-sdk-props-check.mjs` writing `tests/types/sdk-props.solid.ts`
(type-checked by `bun run typecheck`, controllers and default type parameters included), reading
`map/`; `scripts/lint-migration-registry.mjs` (each rebuilt component's files, from `map/`, with
reasoned `exempt` waivers; the map files only grow); the machine and native props gates filtering rebuilt exports out of their tables at
generation time (no component task edits them; a not-rebuilt export without coverage still fails); `scripts/generate-lint-rebuilt.mjs` (the published lint's rebuilt exports);
`scripts/generate-motion-tokens.mjs --check` and `scripts/lint-motion-themes.mjs` (one source of
spring curves). `bun run migration:regen` rewrites every shared generated file (on a conflict in
one: take either side, run it). Self-tests in `bun run test:stylex-vars`
(`scripts/sdk-props-gate.test.mjs`, `migration-lints.test.mjs`, `motion-themes.test.mjs`,
`stylex-interaction-lint.test.mjs`). `affected-e2e.mjs` knows contract files as specs; learning
the seam stays deferred ([decisions](decisions.md#settled)).

### 5.5 Skills and manuals

- `docs/ui-sdk-migration/upgrade.md` — how a ui-sdk bump is done: bump the exact pin, run
  conformance and the props gate, absorb renames in the seam, record in `decisions.md`.

The per-component skills this section first listed (`glaze-port-component`, `glaze-review-port`)
were retired on 2026-11-15 with the one-component-per-PR procedure; the batch procedure is
[`.agents/skills/glaze-build-batch`](../../.agents/skills/glaze-build-batch/SKILL.md). Still
here: [upgrade.md](upgrade.md), the card template [components/_card.md](components/_card.md) and
`scripts/migration-card.mjs <name>`, which fills it from the repository.

### 5.6 Spikes

Each is a throwaway branch, time-boxed, ending in a written verdict with the commands run and
their exit codes. Fable decides go, change of plan, or stop.

| #   | Question                                                                                                                                                         | State                                                                                                                                                                                                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | How do popups animate in and out on UI SDK?                                                                                                                      | Done, [write-up](spikes/S1-presence.md). Core waits for animations that exist when it closes. CSS on `data-ending-style` is the supported path; a JavaScript tween started by an observer is cut. See `decisions.md`. |
| S3  | Pilot vertical slices through every layer, built the UI SDK way: Switch (S), Tabs with its indicator (M), Popover with CSS enter and exit (M, popup), Select (L) | Done: four pilots merged on `next`, records in [pilots](components). The fluid popup look survives as CSS; the estimate is recalibrated in §7.3.                                                                      |
| S4  | Build one consumed gap component as a Glaze primitive (Toc)                                                                                                      | After S3. Prices the gap and proves `src/primitives/*` authoring.                                                                                                                                                     |
| S5  | Wrapper typing: `PartProps`, generics (`Select<T, Multiple>`), native-attribute forwarding and handler order                                                     | Part of the S3 pilots.                                                                                                                                                                                                |
| S6  | Server HTML for a composed Select (value text before mount) and Tabs                                                                                             | Part of the S3 pilots.                                                                                                                                                                                                |

Dropped: S2 (Zag and UI SDK overlays nested in each other). The two never coexist, so the
answer does not affect anything.

Stop condition: S3 shows a pilot costs more than three times its budget for reasons that
will repeat.

## 6. Phases after Phase 0

All work lands on `next`. Order is by dependency, not by coexistence: a component is rebuilt
after the components it composes.

| Phase | Scope                                                                                                                                                                                                                                                                                  | Parallelism                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1     | Controls with no popup: avatar, toggle, switch, checkbox, radio-group, rating-group, segment-group, toggle-group, collapsible, accordion, progress, pagination, scroll-area, slider, tabs, number-input, password-input, pin-input, tags-input, file-upload, carousel, field, fieldset | One worktree per component, 4 at a time                              |
| 2     | Popups: dialog, drawer, popover, tooltip, hover-card, menu (and nav-menu, command-menu touch points), select, listbox, combobox, navigation-menu, toast, sidebar's sheet                                                                                                               | 4 at a time; dialog and popover first, they are composed by the rest |
| 3     | Composite: calendar, date-input, date-picker, color-picker, tree-view                                                                                                                                                                                                                  | 2 at a time                                                          |
| 4     | Gaps as `src/primitives/*`: clipboard, marquee, toc, steps; new styled components on UI SDK: meter, separator. Not built: tour, editable, angle-slider (D3)                                                                                                                            | Per S4                                                               |
| 5     | Delete `src/headless`, `@celados/zag`, the Ark gates, `docs/solid-headless` (to `docs/studies`); rebuild the 9 patterns that import headless; rewrite `AGENTS.md`, README, skill catalog                                                                                               | Serial                                                               |
| 6     | Downstream (§8)                                                                                                                                                                                                                                                                        |                                                                      |

## 7. How a component is rebuilt

### 7.1 Component card

The dispatcher writes one card per component (`bun scripts/migration-card.mjs <name> --write`
fills [components/_card.md](components/_card.md) with what the repository can tell) from the
inventory: the styled
file and its motion and style files, the ui-sdk entry and docs page, the twin to copy, the
stories and tests that are its oracle, its DOM contract rows, withheld keys, known traps, and
a budget in points.

### 7.2 Procedure (implementer)

1. Read the card, the twin, `decisions.md`, `pitfalls.md`, and UI SDK's docs page and example
   for the component. Do not read `dist/*.js`.
2. Read the old styled file, its style and motion files, its stories and tests **for what
   they achieve**: the look, the motion values, the states covered, the scenarios tested.
   Write that down as the component's requirements. Do not carry its structure.
3. Add `src/primitives/<name>.ts`. Build the styled component from UI SDK's example and the twin:
   UI SDK's parts, names and props, Glaze's data props and styles on top. Enter and exit in
   CSS. Selectors only from the DOM contract.
4. Rewrite the stories and tests against the requirements and UI SDK's contract (§5.3). Write
   the conformance contract.
5. Update the props-gate entry, JSDoc, and `map/<component>.json` (old name and shape → new, for the
   downstream codemod).
6. Run: typecheck, lint, the component's Storybook tests, its conformance contract, leak and
   SSR checks. Fix until green. Remove the old file's entry from the legacy ledger.
7. Break it on purpose: one mutation per behavior claim must fail a test.
8. Read the diff cold. Report every command with its exit code, every requirement from step
   2 that was dropped and why, and every open question. Do not widen scope.

### 7.3 Budget

Points: S = 1, M = 3, L = 8, XL = 15.

| Size | Components                                                                                                                                                                                                                      | Count | Points |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------ |
| S    | avatar, toggle, switch, toggle-group, rating-group, collapsible, segment-group, fieldset, radio-group, pagination, progress, password-input, scroll-area, hover-card, checkbox, pin-input, clipboard, marquee, meter, separator | 20    | 20     |
| M    | accordion, tabs, slider, number-input, tags-input, file-upload, carousel, field, popover, tooltip, dialog, drawer, navigation-menu, listbox, steps, toc                                                                         | 16    | 48     |
| L    | menu, select, combobox, toast, tree-view, sidebar                                                                                                                                                                               | 6     | 48     |
| XL   | date family, color-picker                                                                                                                                                                                                       | 2     | 30     |
|      |                                                                                                                                                                                                                                 | 44    | 146    |

**Calibrated from the four pilots (2026-11-13).** All four are merged on `next`: Switch (S),
Popover (M), Tabs (M), Select (L).

| Step                             | Observed                                             |
| -------------------------------- | ---------------------------------------------------- |
| Implementation, to a green PR    | 1h35m to 2h10m, nearly independent of size (M and L) |
| Review (Astra)                   | about 1h                                             |
| Fix round                        | 1h to 3h; the L component took the longest           |
| Merging behind another component | 30m to 1h, all of it conflicts in shared files       |
| Whole cycle, one component       | 5h (M) to 7h (L) agent time                          |

Implementation times are the implementers' own reports; the other rows are approximate, read
from task start and end times. What this says:

- The 2 agent-hours per point guess holds for M and is twice too high for L. Size predicts
  the fix round, not the implementation. Working figures per whole cycle: S 3h, M 5h, L 7h,
  XL 14h. The 38 components left come to about 190 agent-hours.
- Review and fix rounds are more than half of every cycle. The findings were mostly things a
  gate or a written rule would have caught (default type parameters, a test that allowed five
  times its stated time, platform-specific modifiers, a missing panel). Each one is now a gate
  or a rule; the skills in §5.5 carry them to implementers before the review does.
- The serial cost is merging: every pilot edited the same registries (one conformance list,
  one hydration fixture, one Rosetta table, one DOM contract file, generated gates). At four in parallel
  that is the bottleneck, so the registries became per-component files before the bulk phase
  ([conventions §0](conventions.md#0-per-component-files-shared-files-are-not-a-components)):
  two component PRs now touch disjoint files, and the shared generated files are rebuilt by
  `bun run migration:regen`.

Wall clock: at four in parallel with the registries split, the bulk is 1.5 to 2 weeks; with
the rest of Phase 0 (2 days), cleanup and docs (about 1 week) and downstream (about 1 week),
**4 to 5 weeks**, ±30%. The stop condition in §5.6 was not met: no pilot exceeded its budget.
What is deleted is free: 22.8k LOC of headless, 6.6k LOC of headless tests, the Zag repack.

### 7.4 Review manual (reviewer)

The reviewer gets the diff, the card and `decisions.md`, not the implementer's summary.
Every finding is proven by a failing test, a measurement or a quoted line; otherwise it is
marked Suspected.

1. **Contract.** Every ui-sdk key accepted with upstream's type; nothing retyped; withheld
   keys have a reason; generics preserved; `controller` works from outside the root.
2. **Native attributes.** `id`, `data-*`, `aria-*`, `style`, handlers reach the host; a user
   `preventDefault()` stops the built-in handler; Glaze's class and state attributes win.
3. **Behavior.** Conformance contract and `checkPattern` green; no scenario deleted or
   loosened; focus never lands on `body`.
4. **Motion.** Enter and exit are CSS on the starting and ending style attributes; both play;
   closing mid-enter and opening mid-exit; reduced motion; nothing cut short. JavaScript
   motion is present only where CSS cannot do it, and says why.
5. **DOM contract.** No Zag attributes; every selector is listed; no attribute added only to
   feed CSS.
6. **SSR and hydration.** Server HTML sane when closed and when open by default; no
   hydration warnings; ids stable.
7. **No carry-over.** No `#zag`, `src/headless`, `composeProps`, `machineKeys`, `holdProps`,
   `createMachineRoot`, collections, `present` signals, positioner wrappers, attribute
   observers standing in for presence, or a prop kept only because the old component had it.
   Structure matches UI SDK's example unless the card says why not. Ledger entry removed.
8. **Requirements.** Each requirement written in step 2 of the procedure is met or listed as
   dropped with a reason; no user-visible state lost a test.
9. **Docs.** JSDoc on new options; catalog regenerated; stories cover each state.
10. **Evidence.** Commands and exit codes present; the mutation check was done.

Triage by Fable: fix now, record as Known and open, or record as Settled.

## 8. Downstream

Testing an upgraded app end to end and fixing what breaks is the expensive path. Most of the
risk is moved upstream instead.

1. **Codemod first.** `scripts/codemods/ui-sdk/` driven by `map/`: callbacks
   (`(details) => f(details.open)` → `(open) => f(open)`), array values to scalars, the
   `positioning` object to flat props, part renames, `[data-state]` selectors, import paths.
   Verified inside Glaze: revert `patterns/`, `stories/` and `examples/` to the pre-migration
   commit, run the codemod, and the result must typecheck and pass.
2. **The type checker finds the rest.** After the codemod, `tsc` on the consumer lists every
   remaining site. Props are typed, so this is complete for typed call sites.
3. **Consumer-shape contract tests, in Glaze.** App usage reduces to a few
   dozen distinct (component, prop shape) combinations. Each becomes a story in a
   `consumer-shapes` Storybook group and runs under the conformance harness. A shape that
   works there works at every call site that uses it.
4. **Dev tripwires.** In development builds a styled component reports a legacy shape at the
   call site (a details object where a boolean is expected, an array where a scalar is
   expected). A Storybook smoke run then catches untyped leftovers as console errors.

## 9. Living with a beta upstream

- Exact pin on `@ui-sdk/*`; the seam is the only import site.
- A scheduled job bumps the pin on a branch, runs conformance and the props gate, and opens
  a PR with the diff of `map/`-relevant types. Renames are absorbed in the seam.
- Defects and missing hooks go upstream directly, with a failing test.
- `src/primitives/*` follow upstream authoring rules so they can be contributed.

## 10. Risks

| Risk                                             | Signal                | Response                                                                                                                              |
| ------------------------------------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| The fluid popup look does not survive as CSS     | S3 Popover            | Keep the look in CSS as close as `linear()` allows; ask upstream for an exit hook only if a design requirement truly needs JavaScript |
| Upstream renames mid-migration                   | Scheduled bump job    | Seam aliases, `map/` update, codemod rerun                                                                                            |
| No reactive read of component state from outside | S3 (Select, Steps)    | Mirror through `x` / `onXChange`; record the pattern                                                                                  |
| Hydration gaps (Select value text, Tabs)         | S6                    | Report upstream; document; keep Glaze's server output honest                                                                          |
| Gap components cost more than budgeted           | S4                    | Ship `next` without the costly one and say so in the release notes                                                                    |
| Review loop becomes the bottleneck               | Points closed per day | Batch S-size reviews; tighten the card, not the reviewer                                                                              |
