# Pilot C: Tabs on UI SDK

Pilot of the [migration plan](../plan.md#56-spikes), branch `next-pilot/tabs` off `next`
(`7ce7aa4b`), `@ui-sdk/core` and `@ui-sdk/solid` `0.1.0-beta.1`, Solid `2.0.0-rc.21`, Chrome for
Testing (`channel: 'chromium'`, Playwright 1.64.1), 2026-11-13. The old component is `origin/main`
`48e53b51` (Ark/Zag Tabs, the JS pill engine in `src/motion/fluid/tabs`).

> Task 3 (2026-11-14): the look is `src/stylex/tabs.ts` (`@celados/glaze/stylex/tabs`,
> `tabsStyle(options)` → one function per part, the indicator included, and `tabsStyleList`),
> over `src/styles/tabs.stylex.ts`; the component imports public layers only, and
> `stories/fluid/tabs-composed.tsx` builds tabs from `primitives/tabs` + `stylex/tabs`.

## Verdict

- **Tabs are rebuilt the UI SDK way.** `Tabs`, `TabsList`, `TabsTab`, `TabsPanel` and
  `createTabsController` are UI SDK's anatomy and props, verbatim (`MachineProps` is gone for
  Tabs; the SDK props gate checks them). Glaze adds the FF look in CSS over the DOM contract:
  the subtle pill and the underline bar are `TabsIndicator` moving on `--active-tab-*`, the hover
  pill is a per-tab `::before`, the label keeps the semibold width. Geometry is identical to
  `origin/main` (tab and pill boxes equal to 0.5px in `with-icons` and `underline-with-icons`).
- **The indicator is a CSS transition and reaches parity with the JS engine.** No key replay. On
  production builds the first moving frame and the settle are within a frame of `origin/main` for
  every input, and the curve after the first frame matches to 1–5px over 36–126px of travel
  ([below](#indicator-verdict)).
- **Two UI SDK findings, both drafted, neither blocking:** the first selection writes the
  geometry before the direction, so the docs' `[data-activation-direction="none"]` rule makes the
  first move jump ([draft](../upstream/tabs-indicator-first-move.issue.md)); and without a
  default, panels before the list, the server renders no panel
  ([draft](../upstream/tabs-server-default.issue.md)). Both are "Known and open" in
  [decisions](../decisions.md).
- **`Tabs<T>` is generic at the root only.** UI SDK's `TabsTab` and `TabsPanel` take
  `value: string`; conventions say a part keeps upstream's type parameters, so "generic end to end"
  stops at the root and the controller ([Gaps](#gaps)).

## Requirements from the old component

Read from `src/components/tabs.tsx`, `src/motion/fluid/tabs`, `src/styles/tabs.stylex.ts`, the
stories (`Fluid/Tabs`, `tabs-docs`, `tabs-underline-docs`, `tabs-vertical-docs`,
`tabs-nav-docs`, the fixture, `native-props`, `root-provider-navigation`, `pending-values`) and
their specs (`tests/tabs-nav.spec.ts`, `tests/tabs-variants.spec.ts`,
`tests/storybook/tabs-vertical.spec.ts`, `verification/fluid/semantics-tabs.ts`, the tabs cases of
`interactions`, `native-props`, `root-provider-navigation`), for what they achieve.

| #   | Requirement                                                                                        | State                                                                                                                                                                                         |
| --- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | APG tabs: named tablist, `aria-selected`, `aria-controls`, panel labelled by its tab, roving focus | Met by UI SDK; `checkPattern('tabs')` passes on 10 stories LTR and RTL. `aria-controls` is set only while the panel is mounted (server HTML has none on the selected tab; the client adds it) |
| R2  | Subtle activates on Enter/Space (FF), underline on arrows                                          | Met: `activation` defaults to `manual` for subtle, `automatic` for underline (`props.activation ?? …`); an explicit `activation` wins                                                         |
| R3  | Arrows wrap, Home/End, vertical uses Up/Down; RTL flips Left/Right                                 | Met (UI SDK); `loop={false}` stops at the ends (Keyboard story)                                                                                                                               |
| R4  | Disabled tab: dimmed, never selected                                                               | Met. Now focusable by the arrows (UI SDK's documented choice; the APG allows either). Old: skipped                                                                                            |
| R5  | The pill/bar travels to the selection on the moderate spring; mount does not slide                 | Met in CSS ([verdict](#indicator-verdict))                                                                                                                                                    |
| R6  | A key press moves the pill a frame early (optimistic label, key replay)                            | Dropped: measured, the CSS indicator starts no later than the old engine (best shift 0–16ms _earlier_ on keys) without it                                                                     |
| R7  | Hover pill travels between hovered tabs; the selected pill dims while previewing                   | Reshaped: the hover pill is a per-tab `::before` that fades in place (UI SDK has no hover indicator); the dim survives (`:has()` on the list). Approximation, recorded                        |
| R8  | Focus ring travels with keyboard focus                                                             | Reshaped: a per-tab `:focus-visible` outline. Approximation, recorded                                                                                                                         |
| R9  | A selected tab does not widen (semibold ghost)                                                     | Met                                                                                                                                                                                           |
| R10 | `activeLabel`: only the selected tab shows its label (icon tabs), collapse on the fast spring      | Met (grid `0fr`→`1fr`, fast spring; reduced motion fades only)                                                                                                                                |
| R11 | Underline variant: hairline under the list, 2px bar, hover pill on the control height              | Met                                                                                                                                                                                           |
| R12 | Vertical: subtle and underline; the bar on the inline-start edge                                   | Met                                                                                                                                                                                           |
| R13 | RTL: geometry mirrors, hairline/bar on the right in vertical                                       | Met (`:is([dir="rtl"] *)`)                                                                                                                                                                    |
| R14 | Resize while active: the indicator follows its tab                                                 | Met (UI SDK observes size); window resize and list scroll covered                                                                                                                             |
| R15 | Reduced motion: no travel                                                                          | Met (`transitionProperty` keeps opacity only)                                                                                                                                                 |
| R16 | Forced colors: the selection stays visible                                                         | Met: Highlight outline (subtle), Highlight bar and CanvasText hairline (underline)                                                                                                            |
| R17 | `size`, `color`, `highContrast`, `styles`, `class` (function of state), native attributes/handlers | Met; handlers compose ahead of UI SDK (`preventDefault()` stops it)                                                                                                                           |
| R18 | `TabsRootProvider` / `useTabs`: drive the selection from outside                                   | Reshaped to `createTabsController<T>()`                                                                                                                                                       |
| R19 | `deselectable`                                                                                     | Dropped: UI SDK has no deselection by the user; `value={null}` (controller `select(null)`) still clears it programmatically                                                                   |
| R20 | `TabsNav` / `TabsNavItem`: page links with the tab look, current page marked                       | Reshaped to UI SDK's Route Tabs ([decision](#tabsnav))                                                                                                                                        |
| R21 | Lazy panels, keep mounted                                                                          | Met (`keepMounted` on the panel), plus `hiddenUntilFound` (find in page opens the panel)                                                                                                      |
| R22 | A pending controlled `value` does not throw                                                        | Met through `oncePending`, on dev and production builds (`pending-values.spec.ts`)                                                                                                            |
| R23 | Server rendering and hydration                                                                     | Met with a default; without one and panels first, the [server gap](#server-rendering-and-hydration)                                                                                           |

## Indicator verdict

Measured with one sample per animation frame (the indicator's `getBoundingClientRect()` in a
`requestAnimationFrame` callback), three runs per row, production Storybook builds of
`origin/main` and this branch, Chrome for Testing, 60Hz, 1× tempo. Times are ms after the input
event. Data: [tabs-frames.json](tabs-frames.json).

| Story / input                             | Travel | First moving frame, old → new | Settled, old → new        | Best shift (new later by) | Residual after shift |
| ----------------------------------------- | ------ | ----------------------------- | ------------------------- | ------------------------- | -------------------- |
| `with-icons`, first click                 | 224px  | 43.5–46.1 → 45.5–49.8         | 179.0–181.8 → 159.4–162.5 | 0 to 7ms                  | 22–56px              |
| `with-icons`, second click                | 98px   | 32.1–32.8 → 31.7–33.1         | 148.0–165.8 → 146.5–148.6 | −5 to −3ms                | 2.3–3.7px            |
| `with-icons`, Enter (manual)              | 126px  | 19.9–30.4 → 19.2–30.4         | 153.6–162.0 → 151.1–161.6 | −16 to −5ms               | 2.0–6.5px            |
| `underline-with-icons`, first click       | 190px  | 40.2–43.3 → 43.8–47.1         | 161.8–163.7 → 161.8–164.5 | 2 to 7ms                  | 15–38px              |
| `underline-with-icons`, second click      | 83px   | 32.0–34.7 → 30.6–32.9         | 148.5–150.1 → 146.1–148.6 | −5 to −2ms                | 0.9–2.7px            |
| `underline-with-icons`, ArrowRight (auto) | 107px  | 23.4–33.3 → 22.0–32.2         | 149.0–159.5 → 139.2–146.3 | −11 to −1ms               | 2.3–4.6px            |
| `vertical-underline`, ArrowDown (auto)    | 36px   | 27.6–35.0 → 24.4–35.9         | 127.2–133.3 → 124.8–133.2 | −11 to 2ms                | 1.0–1.9px            |

The first click is the only row with a large residual, and it is the old engine's shape, not a
lag: the first painted frame after the first selection lands ~45ms after the click on both builds
(the panel swap is in that frame), already about 57% along, and the old engine then stalls for two
frames. `with-icons`, run 2, left edge in px:

| ms after click | ~45      | ~63 | ~80 | ~96 | ~112 | ~129 | ~145 | ~162 | ~179 |
| -------------- | -------- | --- | --- | --- | ---- | ---- | ---- | ---- | ---- |
| old (JS)       | 202, 211 | 217 | 252 | 272 | 281  | 285  | 287  | 287  | 288  |
| new (CSS)      | 191      | 239 | 264 | 277 | 283  | 286  | 287  | 288  | 288  |

Dev-server runs (3 repeats each) gave the same picture: first frame and settle within a frame,
the CSS 0–13ms earlier, residual 1.2–4px on second moves.

**Mount and hydration.** The first painted frame already has the indicator on the selected tab
(the variables are unset before the first measure, so `left: var(--active-tab-left)` is `auto`
and does not interpolate); the only change after it is a ≤1.1px width settle while the font loads.
Server HTML has the indicator with no geometry (width 0, invisible); at hydration it appears on the
tab without travel. The old pill was client-only too. Tests: `no slide-in on mount` (Storybook)
and the indicator assertions in `tests/ssr/hydration`.

**The first move after mount, and UI SDK.** UI SDK's docs skip the transition while
`data-activation-direction="none"` "to avoid animating the first placement". On the first
selection the variables change one task before the direction leaves `none`, so with that rule the
first move jumps. Reproduced on raw `@ui-sdk/solid/tabs` with only the docs' CSS (a scratch story,
not committed), three runs each: automatic first click and first ArrowRight, manual first click
and first Enter — 0 in-flight frames each; a second click 10 frames over ~197ms. Glaze's indicator
has no `none` rule (unset variables already keep the first placement still), and the
`first move after mount travels` / `first key press after mount travels too` tests fail if one is
added. [Draft](../upstream/tabs-indicator-first-move.issue.md).

**Tokens.** `transitionDuration: motion.moderateSpringDuration` ×4 for `left, top, width, height`,
`moderateSpringEasing`; opacity 80ms for the preview dim. The `tempo` global scales them (5× test).
Lightning CSS: no `animation`, nothing to declare.

## Decisions

### Variants

`subtle` and `underline` stay styled variants of one component, as conventions place a look:
an own `variant` prop on `Tabs`, not a UI SDK prop and not a DOM attribute. The parts read it from
a Glaze context (`TabsLookContext`), since UI SDK's state does not carry it and the selectors
must not invent an attribute. The variant also picks the default `activation` (R2), the one
behavioral difference; `activation` stays UI SDK's prop and overrides it.

### TabsNav

`TabsNav` / `TabsNavItem` are gone; page links use UI SDK's **Route Tabs**: `Tabs` with
`value` from the route and `TabsTab` with `render` returning an `<a href>`. Stories
`LinksUnderline`, `LinksSubtle`, `LinksRouter` (client router: the app's `onClick`
`preventDefault()`s and pushes, for an uncancelled, unmodified primary click only). Semantics change from `nav` + `aria-current="page"` to
`tablist` + `aria-selected`, which is UI SDK's documented answer for this case. UI SDK's
NavigationMenu has `current` and an `--active-item-*` indicator and is the better fit for a real
site navigation; it was not adopted in this pilot because NavigationMenu is its own migration
item and the old TabsNav call sites are route-tab-shaped. Map rows (revised after review): two
classes. Route tabs (the links switch a region the page marks as the selected tab's
`TabsPanel`): `TabsNav` → `Tabs` + `TabsList` + `TabsPanel`, `TabsNavItem` → `TabsTab` with
`render`. Site or page navigation with no associated region is not tabs: `kind: "manual"`,
plain links in a `nav` with `aria-current="page"` (or NavigationMenu), never converted
mechanically ([conventions §10](../conventions.md#route-tabs-or-navigation)).

### Content ownership

`TabsTab` takes data props (`label: string`, `icon?: IconComponent`) and withholds `children`
(map: "row structure is Glaze's; free-form content uses `@ui-sdk/solid/*` directly"). `TabsPanel`
takes `children`. `TabsList` takes children (the tabs) and renders the indicator after them;
`TabsIndicator` is not exported from the styled module.

### Not generic below the root

`Tabs<T>` and `createTabsController<T>()` infer `T` (the gate instantiates `string`,
`'inbox' | 'drafts' | 'sent'`, `` `tab-${number}` `` and checks inference with `exactly<>`). The
call in `patterns/blocks/prediction-market` infers its union without a cast. `TabsTab` and
`TabsPanel` take `value: string` because UI SDK's do.

## Server rendering and hydration

`tests/ssr/hydration` renders three Tabs: list first with `defaultValue="b"` (underline), panels
first (a bottom bar) with `defaultValue="b"`, panels first with no default. The first two are
right in the server HTML (tab b selected, panel b rendered), claim all their nodes (25 server nodes
claimed, no hydration warning) and stay live. The third has the first tab selected and **no
panel** in the server HTML; the client adds it at hydration. `checkServer` flags every no-default
Tabs, list first or not ("`tab` reads option `value`"), reproduced twice. The hydration test
asserts the gap and fails once upstream fixes it.
[Draft](../upstream/tabs-server-default.issue.md).

**What stories and call sites do:** every Tabs in the stories, the fixture, `examples/studio`,
the patterns and CommandMenu sets `value` or `defaultValue`, so none hits the gap. Storybook does
not server-render.

## map/tabs.json, DOM contract, ledger

- `map/tabs.json` `tabs`: every name and shape apps used — `Tabs`, `TabItem` → `TabsTab`, `TabsList`,
  `TabPanel` → `TabsPanel`, `TabsNav`, `TabsNavItem`, `TabsRootProvider` / `useTabs` →
  `createTabsController`, `value`, `label`, `onValueChange` (`(value, details)`), `variant`,
  `render`, `activationMode` → `activation`, `loopFocus` → `loop`; dropped: `deselectable`,
  `navigate`, `onFocusChange`.
- `dom-contract/tabs.json` `tabs` (and the regenerated `.md`): parts, observed attributes (indicator
  geometry with the first-move note), Glaze rows (label stack, collapsing label, hover pill).
- `legacy-ledger.txt`: 301 → 293 (import entries 115 → 114): `src/components/tabs.tsx`,
  `src/styles/tabs.stylex.ts`, the three deleted specs, and `src/styles/{progress,segment-group,
  toggle}.stylex.ts`, which lint demanded off once `data-orientation` entered the contract (they
  only select it) — see [Gaps](#gaps).

## Call sites

Updated: `src/components/command-menu.tsx`; `examples/studio/src/pages/{archive,inbox,member,
members,project}.tsx`, `examples/studio/src/{picker,task-sheet}.tsx`;
`patterns/blocks/prediction-market/index.tsx`; `scripts/fixtures/packed-layout.tsx`,
`scripts/verify-consumers.mjs`, `scripts/verify-layout-consumer.mjs`,
`scripts/verify-stylex-consumer.mjs`; stories `fluid-fixture`, `pending-values-probe`,
`foundations/color`, `native-props` (tabs case moved to the Tabs stories),
`root-provider-navigation-cases` (TabsHeld removed; the controller story replaces it).

CommandMenu: UI SDK focuses a tab on pointer press, which took focus from the search field. Its
tabs now `preventDefault()` pointer clicks (`event.detail !== 0`) and select through the menu's
own handler; the keyboard path is unchanged. Covered by `tests/fluid.spec.ts` (CommandMenu).

## Tests (plan §5.3)

- `tests/storybook/tabs.spec.ts` (29): look, no widening, travel on the spring (first move, first
  key press, later moves, 1× durations), no slide-in, hover pill and dim, focus ring, underline
  bar/pill, page-level tabs, variant switch, vertical ×2, RTL, resize and scroll, rapid clicks,
  reduced motion, `activeLabel`, forced colors, controller, `keepMounted`, `hiddenUntilFound`,
  links, router link, panels first, native props, leak (with a positive control).
- `tests/conformance/tabs.contract.ts`: `checkPattern('tabs')` on 10 stories, 10 scenarios, LTR
  and RTL. The Keyboard story is excluded from the pattern check (`loop={false}` is not APG; its
  own scenario covers it).
- `tests/storybook/pending-values.spec.ts`: Tabs case.
- `tests/ssr/hydration`: three Tabs sections.
- Leak check: mount/unmount cycles retain no tab part on the production build; the positive
  control test (tabs something still holds) is seen. Mutation: retaining the unmounted roots in a
  module array is caught (84 detached nodes).

### Mutations (one per behavior claim)

All against the dev server unless noted; each was reverted.

| Claim                                            | Mutation                                                | Result                                 |
| ------------------------------------------------ | ------------------------------------------------------- | -------------------------------------- |
| indicator travels on the moderate spring         | transition opacity only                                 | caught                                 |
| the first move after mount travels               | add the docs' `[data-activation-direction="none"]` rule | caught (2 tests)                       |
| no slide-in on mount                             | fallback `var(--active-tab-left, 0px)`                  | caught                                 |
| hover pill previews                              | hover opacity 0                                         | caught                                 |
| selected tint dims while previewing              | dim 1                                                   | caught                                 |
| ring on keyboard focus only                      | ring always                                             | caught                                 |
| underline bar 2px                                | 0                                                       | caught                                 |
| underline hover pill on the control height       | inset 0                                                 | caught                                 |
| a selected tab does not widen                    | ghost normal weight                                     | caught                                 |
| selected label lights and bolds                  | no semibold                                             | caught                                 |
| vertical bar on the start edge                   | 0                                                       | caught                                 |
| RTL hairline on the right                        | drop the RTL position                                   | caught                                 |
| reduced motion drops travel                      | drop the reduced branch                                 | caught                                 |
| `activeLabel` collapses the others               | `1fr` always                                            | caught                                 |
| forced colors outline the selection              | drop the outline                                        | caught                                 |
| subtle activates manually by default             | `'automatic'`                                           | caught (conformance)                   |
| underline activates automatically by default     | `'manual'`                                              | caught (conformance)                   |
| native handlers reach the tab, the app first     | omit `onKeyDown`                                        | caught                                 |
| class as a function of state reaches the tab     | drop `props` from `withStyleX`                          | caught                                 |
| controller reaches UI SDK                        | omit `controller`                                       | caught                                 |
| disabled reaches the tab                         | omit `disabled`                                         | caught (conformance)                   |
| `hiddenUntilFound` reaches UI SDK                | omit it                                                 | caught                                 |
| the list renders the indicator                   | `hidden`                                                | caught                                 |
| a pointer pick keeps CommandMenu's field focused | return before `preventDefault`                          | caught (`fluid.spec.ts`)               |
| `Tabs<T>` infers                                 | drop the type parameter                                 | caught (gate: "inferred another type") |
| `TabsTab` withholds `children`                   | stop omitting it                                        | caught (gate: `withholds children`)    |
| no extra keys                                    | add `navigate`                                          | caught (gate: `extra navigate`)        |
| UI SDK keys are spread, not whitelisted          | omit `loop` from the type                               | caught (gate: `missing loop`)          |
| server HTML / hydration                          | render the indicator client-only                        | caught (`test:ssr:hydration`)          |
| no leak (production)                             | retain unmounted roots in a module array                | caught (84 detached)                   |
| a pending `value` renders (production)           | drop `oncePending`                                      | **survived**; see below                |
| a pending `value` renders (production)           | drop `oncePending` and the look provider                | caught                                 |

`oncePending` alone survives because `TabsLookContext`'s provider sits between it and UI SDK and
absorbs the pending read. `oncePending` is kept as conventions require; the finding is a
[question](#questions-conventions-did-not-answer).

## Gaps

Each with the smallest proposed change; local stand-ins are marked.

1. **"Generic end to end" stops at the root.** UI SDK's `TabsTab` / `TabsPanel` are not
   generic, and the gate has nothing to instantiate on them. Proposed: ask upstream for
   `TabsTab<T>` / `TabsPanel<T>` (or a typed `createTabs<T>()` returning parts); until then a
   part's `value` is `string`. No stand-in.
2. **The DOM-contract vocabulary is global.** Adding `data-orientation` for Tabs took three
   unrelated files off the legacy ledger (Progress, SegmentGroup, Toggle select only that
   attribute). Proposed: key the lint's vocabulary per component (`dom-contract/tabs.json` already
   groups by component). Stand-in: the three entries are removed, as lint demanded.
3. **A root's look reaching its parts.** Conventions do not say how an own prop on the root
   (`variant`) reaches parts that UI SDK renders. Used a Solid context (`TabsLookContext`).
   Proposed: a conventions line ("a root-only look prop reaches parts through a Glaze context; no
   DOM attribute").
4. **The provider masks the `oncePending` mutation.** Proposed: conventions say where
   `oncePending` sits relative to Glaze providers, and the pending spec gains a case that a
   provider cannot satisfy (or the mutation check removes both).
5. **Where an always-rendered decorative part goes.** The indicator is rendered by `TabsList`,
   not exported. Proposed: a conventions line for decorative UI SDK parts.
6. **UI SDK's `data-activation-direction="none"` advice breaks the first move.** Glaze does not
   use it ([draft](../upstream/tabs-indicator-first-move.issue.md)). Proposed: a pitfalls entry.
7. **`checkPattern` requires wrapping**, so a `loop={false}` story cannot be in the pattern list.
   Proposed: a per-story option in the contract (`pattern.stories[].options`) when the runner
   next changes; stand-in: the story is excluded with a comment.
8. **Manual gate edits.** The machine-props gate's `'tabs#Tabs': {}` entry and the native-props
   gate's stale `tabs#TabsNavItem` exemption had to be removed by hand. Proposed: the generators
   drop entries for modules in `map/tabs.json`.
9. **App attributes in stories** must be `data-probe` for the DOM-contract lint (`data-view-id`
   was rejected). Proposed: a conventions line.

## Questions conventions did not answer

- How a root's own look prop reaches parts (context used) — Gap 3.
- Whether a variant may change a behavior default (`activation`); done here, recorded in
  [Variants](#variants).
- Where `oncePending` goes when the root wraps UI SDK in a provider — Gap 4.
- Whether a decorative UI SDK part is exported — Gap 5.
- Whether a story whose props depart from the APG (`loop={false}`) belongs in the pattern check —
  Gap 7.
- Route tabs vs NavigationMenu for page navigation (route tabs chosen; NavigationMenu is its own
  item).

## Commands run

Final run on the branch head, exit codes:

| Command                                                                                                                                                                          | Exit | Result                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------- |
| `bun run typecheck`                                                                                                                                                              | 0    | 5/5 projects ok                                          |
| `bun run lint`                                                                                                                                                                   | 0    | all gates and lints, deadcode ok                         |
| `bun run skill:check`                                                                                                                                                            | 0    | 78 modules                                               |
| `bun run test:stylex-vars`                                                                                                                                                       | 0    | 171 pass                                                 |
| `bun run test:ssr`                                                                                                                                                               | 0    | 200 passed                                               |
| `bun run test:ssr:hydration`                                                                                                                                                     | 0    | 4 passed                                                 |
| `GLAZE_REMOTE=true GLAZE_STORYBOOK_URL=… playwright test tests/storybook/tabs.spec.ts tests/conformance tests/storybook/pending-values.spec.ts tests/fluid.spec.ts` (dev server) | 0    | 251 passed, 2 skipped (the leak pair is production-only) |
| `bun run storybook:build`                                                                                                                                                        | 0    |                                                          |
| `GLAZE_STORYBOOK_STATIC=true playwright test tests/storybook/tabs.spec.ts tests/conformance tests/storybook/pending-values.spec.ts` (production)                                 | 0    | 128 passed                                               |
| `GLAZE_SWEEP_ONLY='^fluid-tabs--\|^fluid-command-menu--\|^probes--pending-values\|^patterns-blocks-prediction-market' bun run test:diagnostics`                                  | 0    | 39 stories, 0 findings                                   |

`vp lint` reports a `solid(reactivity)` warning at `src/components/tabs.tsx` (the `oncePending`
call), the same warning Switch and Popover carry there; not an error.

## Wall-clock time

| Part                                                                            | Time       |
| ------------------------------------------------------------------------------- | ---------- |
| Reading (plan, conventions, decisions, pitfalls, pilots, UI SDK docs, old Tabs) | 25 min     |
| Building (component, styles, stories, frame study)                              | 25 min     |
| Call sites                                                                      | 10 min     |
| Tests (spec, contract, SSR, pending, mutations, runs)                           | 50 min     |
| Docs (map, DOM contract, ledger, drafts, this page)                             | 20 min     |
| Total (19:30–21:40 CST; per part approximate)                                   | 2 h 10 min |
