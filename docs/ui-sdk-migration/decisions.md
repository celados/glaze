# UI SDK migration: decisions

What is settled, what is known and open, and what to revisit. A reviewer never re-raises a
Settled item. Each entry is dated and names its evidence.

## Settled

- **FF 8902526 and Harness 0.4 (2026-12-29).** Solid (2.0.6) and UI SDK (beta.26) were already the
  newest. FF's Guardrails are not ported: Glaze's design rules are its own lint preset. Fallow 4
  moved cycles and boundaries out of `dead-code`, so `deadcode` runs
  `--only-analyses dead-code,architecture`, and the nine rules it lowered to `warn` are set back to
  `error` in `.fallowrc.jsonc`. Details: [fluid-sync](../fluid-sync.md#sync-2026-12-29-80c6f1f--8902526).
- **Solid 2.0.6 sync (2026-12-24).** The Solid core and Web peer floor is `^2.0.6` so streamed
  apps receive the fix for claiming detached fallback nodes during root preload
  ([solidjs/solid#5411](https://github.com/solidjs/solid/issues/5411)). Signals 2.0.6 also preserves
  staged derivations when a lane dissolves ([solidjs/solid#5412](https://github.com/solidjs/solid/issues/5412)).
  Diagnostics is 2.0.6, and the compiler and Babel plugin are 2.0.5.

- **Upstream sync 2026-12-18: UI SDK `0.1.0-beta.26`, FF `80c6f1f`, released as 2.0.1**. UI SDK moved beta.24 → beta.26 (beta.25
  skipped: its Listbox leak, vercel-labs/ui#2339, is fixed in beta.26); no part, prop, attribute or
  variable was renamed. Stand-ins removed: the Command `showFromTop` scroll (vercel-labs/ui#2111),
  `RUN_WITH_ANCESTOR_OWNER` allowlist entries (vercel-labs/ui#2011), the Checkbox indicator
  starting durations; Command's `escapeKeepsList` known problem; the hue rail now reads UI SDK's
  `--color-slider-spectrum`. New minor defect filed: vercel-labs/ui#2374 (a first-load Drawer
  drops an outside or Escape dismissal before its sheet module loads; specs wait for focus in the
  sheet). FF's TableOfContents became `Toc` (the NavMenu-list look retired, no variant; one
  scroll spy, FF's) — see [fluid-sync](../fluid-sync.md#sync-2026-12-18-0a430b9--80c6f1f) and
  [fluid-port/toc](../fluid-port/toc.md). Kbd keeps FF's 2px corners and 11px type under every
  shape and size (FF `lib/key-cap.tsx:7`); InputMessage's Tab hint is that cap. FF's own Kbd, Toolbar, NumberField and Autocomplete (PR
  #173) restyle Glaze's UI SDK components of those names; behavior stays UI SDK's. 2.0.0 was tagged
  but never published: its CI met FF's new `number-field` page mid-run.

- **Button is a styled component on UI SDK with data props; `buttonStyle` / `button` default to a flex row**
  (2026-12-09, cross-model review by Claude Opus and GPT Astra). `@celados/glaze/button`
  exports `<Button>` over `@ui-sdk/solid/button`, taking `label`, `leadingIcon`, `trailingIcon`,
  `shortcut`, `loading`, and styling options, and withholding `children` (the same content-ownership
  rule as `Toggle` and `ToolbarButton`; `iconOnly` is derived from `label === undefined`; custom
  `busyContent` and free-form content compose `@ui-sdk/solid/button` with `buttonStyle()` /
  `button()`). `@celados/glaze/stylex/button` exports `buttonStyle(options)` (`{ root, label, icon,
  shortcutCap }`), `buttonStyleList(options)`, and `button(options, ...styles)` root sugar, dropping
  `row`, `buttonIcon()`, `buttonIconStyleList()`, `buttonVars.iconMargin`, and the `inline-block`
  root-trim path. `root` is always a centered `inline-flex` row with `size.buttonGap`, so bare
  glyph + text children on `button()` align automatically; `label` keeps cap-trim on boxed variants
  with `overflowX: 'clip'; overflowY: 'visible'` so descenders are not cut (untrimmed on `link`).
  `::before` remains the 1px press-collapse surface; `::after` combines the 44px coarse-pointer
  touch target at rest with the CSS loading spinner under `[aria-busy="true"]`. Because UI SDK's
  button slot always emits `"aria-busy"` (shadowing direct JSX props), `<Button>` injects external
  `loading` via `merge` inside `render`, keeping `partProps.children` lazy for SSR hydration while
  letting UI SDK's async `onClick` pending state win.
- **Chart kit is a public composition layer and owns custom content via `overlay`**
  (2026-12-01, [chart port plan](../charts/port-plan.md)). All 16 ported charts live in
  `src/components/*-chart.tsx` and follow Glaze's ownership rule: styled chart components take
  data props only — never `children`, never `overlay`. Custom content that read bklit's React
  contexts (`useChart()`, segment stats headers, plot-space annotations, sankey/sunburst/choropleth/heatmap
  overlays) moves to the public chart kit layer: `@celados/glaze/charts/kit` (`src/charts/kit.ts`,
  explicit named exports of table, style, theme/surface, palette, gradient, formatter, scale and
  projection helpers, `PlotOverlay` and shared config types — never `export *`) and one
  `@celados/glaze/charts/<family>` barrel (`src/charts/<family>/index.ts`) for each of the 15
  families, uniformly exporting `<Family>Shell`, `<Family>ShellProps`, `<Family>ChartState`,
  `<Family>ChartProps` and (for carrier-based families) `<family>Table` (`charts/cartesian` exports
  `CartesianShell` and `TimeSeriesShell`). Every family shell accepts
  `overlay?: (chart: <Family>ChartState) => JSX.Element`,
  where `<Family>ChartState` exposes reactive Solid accessors and imperative actions with zero
  reactive overhead when `overlay` is omitted. Internal chart modules (`src/charts/**` outside the
  16 public entries and all of `src/motion/chart/**`) are not exported and are blocked from
  `src/components/*` by `scripts/lint-component-imports.mjs` and `scripts/verify-package-boundary.mjs`.
  The temporary chart fallow entries in `.fallowrc.jsonc` are removed and dead code deleted.
- **Glaze carries declarative charts on `@tanstack/charts` across the existing four layers**
  (2026-11-30; supersedes `docs/beui-sync.md`'s 0.20 "Glaze carries no chart library" note).
  `@tanstack/charts` is an optional peer dependency (`peerDependenciesMeta` optional) reached
  solely through `src/primitives/chart.tsx` (`<Chart />` Solid 2 host over
  `createChartRendererAdapter` with SSR `prerender()`, plus `defineChart`/marks/motion
  re-exports). Styling mirrors `markdown`: plain unlayered `src/chart.css` driven by `--chart-*`
  and `--ts-chart-*` tokens bound by `src/styles/chart.stylex.ts` (`@celados/glaze/stylex/chart`),
  with CSS host-attribute hover dimming instead of mark `states`. Atomic charts (`area-chart`,
  etc.) live in `src/components/`; domain-heavy charts (Sankey, Choropleth, Candlestick) belong
  in `patterns/`.
- **Adopt, do not port** (2026-11-13, [plan §0](plan.md#0-principle)). Nothing is written to
  match the Ark/Zag layer. Experience carries over; mechanism does not. No compatibility
  layer, no bridge, no dual-backend test helpers.
- **Popup enter and exit are CSS on `data-starting-style` / `data-ending-style`**
  (2026-11-13, [S1](spikes/S1-presence.md) and UI SDK's `styling-and-animation` page). Core
  waits for animations that exist at the moment it closes, which CSS keyed on the ending
  style always does. An attribute observer that starts a JavaScript tween is cut, and is not
  used. S1 also showed a CSS sentinel can hold a JavaScript tween; that stays a fallback for a
  design requirement CSS cannot meet, not the default.
- **`keepMounted` is not used for animation** (2026-11-13, S1).
- **Styled components hold no `present` state** (2026-11-13, S1). Core owns mounting.
- **Part names and anatomy are UI SDK's** (2026-11-13). Old names survive only as codemod
  inputs in `map/<name>.json`.
- **Tests are rewritten per component on `next`** (2026-11-13). PR 350 (dual-backend state
  helpers on `main`) was closed unmerged; its review is kept as the list of mechanism
  assertions to rewrite: container focus in menu, listbox and breadcrumb specs; Positioner
  measurements in navigation-menu, hover-card and the root-provider specs; `data-placement`;
  carousel `data-current`. The virtual focus in `input-message` and the date-picker time
  field is Glaze's own and is not a behavior-layer mechanism.
- **A popup's CSS enter starts two frames after the press** (2026-11-13,
  [Popover pilot, settled decisions](components/popover.md#settled-decisions), frame data in
  [popover-frames.json](components/popover-frames.json)). UI SDK holds `data-starting-style` for one
  painted frame and a CSS transition starts in the next; accepted as UI SDK's behavior. No
  negative `transition-delay` (its right value depends on the refresh rate).
- **Reduced motion is fade-only for popups** (2026-11-13,
  [Popover pilot R13](components/popover.md#requirements-from-the-old-component)): the opacity
  transition stays, slide and scale go.
- **Leak checks run on production builds only** (2026-11-13,
  [Popover pilot, leak check](components/popover.md#leak-check)). Solid's dev attribution table
  retains re-run scopes and their elements; a dev-build leak check measures that, not the
  component.
- **`PopoverArrow` and `PopoverShortcut` get no styled parts until a design exists** (2026-11-13,
  [Popover pilot](components/popover.md#settled-decisions)). They are not exported from the styled
  module; the seam keeps them. The same holds for any UI SDK part without a Glaze design.
- **`container` is the documented answer for a popup inside a clickable row** (2026-11-13,
  [Popover pilot, call sites](components/popover.md#call-sites): ai-sidebar). Popups render in place and
  presses bubble through the DOM; `container` moves the DOM out while keyboard order follows the
  trigger.
- **An explicit accessible name on Popover content takes precedence** (updated 2026-12-18,
  UI SDK `0.1.0-beta.26`, superseding [Popover pilot R20](components/popover.md#requirements-from-the-old-component)).
  UI SDK only generates `aria-labelledby` from the title when the app supplies neither
  `aria-label` nor `aria-labelledby`. See the Native test in `tests/storybook/popover.spec.ts`.
- **Gap components are rebuilt only when something consumes them** (2026-11-13,
  [plan](plan.md#4-decisions-2026-11-13) D3). Not built: tour, editable, angle-slider.
- **The legacy ledger lists every file not yet on UI SDK** (2026-11-13, Switch pilot review):
  files that import the Ark/Zag layer, name Zag's DOM vocabulary, or (under `src/styles`,
  `src/motion`, `src/components`, `tests`) select on DOM the [DOM contract](dom-contract.md)
  does not list. It may only shrink against the base branch (`scripts/lint-legacy-ledger.mjs`).
- **The styled host is UI SDK's part** (2026-11-13, [Switch pilot](components/switch.md)): native
  attributes, `class`, `style` and `render` land on the part UI SDK documents as the root
  element (Switch: the `<button role="switch">`), not on a Glaze wrapper.
- **CSS approximations of the old motion are accepted** (2026-11-13, Switch pilot): a CSS
  transition reverses without carrying spring velocity, and hover is `@media (hover: hover)
  and (pointer: fine)` instead of a `pointerType` check.
- **`src/vite.js` is not changed for `:dir()`** (2026-11-13). Styles select right to left
  with an ancestor `[dir="rtl"]` ([pitfalls](pitfalls.md#styling)).
- **Patterns, stories, tests and examples may import `@ui-sdk/solid/*` directly**
  (2026-11-13, [plan §3](plan.md#3-target-architecture) rule 5): they are consumers. The seam
  rule binds `src/**` only (`scripts/lint-sdk-boundary.mjs`).
- **`scripts/affected-e2e.mjs` learning the seam is deferred** (2026-11-13) until enough
  components are rebuilt that selecting by story id misses one.

- **One set of conventions** (2026-11-13, integration of PRs 351 and 353):
  [conventions.md](conventions.md) is what the next implementer follows; the pilot reports are
  records.
- **One style-merge helper, no CSS parsing** (2026-11-13, integration item 1):
  `withStyleX(() => stylex.props(...), props)` and `mergeStyle()` in
  `src/stylex/compose.ts`. Styles stay objects end to end (`stylex.props()`, not
  `stylex.attrs()` text); an app's text style is kept as text, never split. Popover's
  `partAttrs()` (which split on `;` and truncated data URLs) is gone. Evidence:
  `tests/storybook/style-merge.spec.ts`, the SSR case in `tests/ssr/solid.test.tsx`.
- **One source of spring curves** (2026-11-13, integration item 2; closes Switch's B7): the public
  `motion.<tier>SpringDuration` / `<tier>SpringEasing`, generated by `motionTokens()`
  (`scripts/generate-motion-tokens.mjs`). Popup enters and the Switch thumb read them; Switch's
  hand-written 160ms values are gone (moderate is 200ms). A static `createTheme(motion, …)` must
  restate every key of a tier it touches (`scripts/lint-motion-themes.mjs`).
- **The shared props gate is the only props gate** (2026-11-13, integration item 3): it checks
  real signatures and aliases, generic instantiations and call-site inference, own and withheld
  keys, and the controller (`map/<name>.json` `controller`). No component keeps a local props test; the
  failure modes are fixtures in `scripts/sdk-props-gate.test.mjs`.
- **One conformance runner** (2026-11-13, integration item 3): `tests/conformance/contract.ts`
  runs every contract, popups included (`popup.content`, motion steps and expectations), and runs
  `checkPattern` through the Storybook preview's `__uiSdkTesting` hook. Leak checks use
  `tests/storybook/leaks.ts`.
- **A popup is checked only once it is open** (2026-11-13, integration item 4): before
  `checkPattern`, the runner waits for the root to be visible, then for the pattern's expected
  focus, then for motion to settle, and runs the checker once. A motion-only wait returned while
  UI SDK's sheet was `data-open` and `hidden` (`tests/conformance/runner.spec.ts`).
- **A dragged element sets `touch-action: none`** (2026-11-13, integration item 5): the bare
  Switch lacked it and a finger drag was canceled as a pan.
- **Zag popups pass `--available-height` and `--available-width` down themselves while both
  layers share a page** (2026-11-13, integration): UI SDK registers both non-inheriting
  page-wide once one of its popups mounts, which collapsed the Zag lists' max height (the Zag
  Select's "beside a UI SDK popup…" test, removed with it in the Select pilot) and let a Zag
  panel take 320px in a narrower space (`tests/storybook/popup-coexistence.spec.ts`). Each Zag
  popup's positioner (combobox, menu, date-picker and its time list, hover-card, tour) sets
  `--zag-available-height: var(--available-height)` and
  `--zag-available-width: var(--available-width)`, and its surface reads those; Glaze does not
  re-register the properties (UI SDK's model stands). Both variables, the probe and the two
  tests are removed with the last Zag popup.
- **Content ownership has three classes** (2026-11-13). A region the app fills takes `children`:
  Popover body, Dialog body, Tab panel, Accordion panel, Tooltip content. A row or trigger whose
  structure Glaze designs takes data props (`label`, `icon`, `description`, `shortcut`) and no
  `children`: MenuItem, SelectItem, ComboboxItem, Tab trigger, SegmentedControl item; upstream's
  `children` is withheld in `map/<name>.json` with the reason "row structure is Glaze's; free-form
  content uses `@ui-sdk/solid/*` directly". A part with no content of its own (Switch, Checkbox
  control, Slider) withholds `children` for the reason recorded for Switch. Rule:
  [conventions, section 5](conventions.md#5-content-ownership-per-part).
- **Spring curves have one source** (2026-11-13): `springCss()` in
  `src/motion/fluid/motion-tokens.ts`. The toast stack's own sampler is gone (it settled a toast in 256ms
  where the tokens give 250ms), and `scripts/lint-spring-source.mjs` fails
  on a `linear()` easing or one of motion's easing generators anywhere else in `src/`.
  `scripts/lint-motion-themes.mjs` follows renamed imports, namespace members and local aliases
  of `motion` and `createTheme`.

- **A label click opens a Select's list** (2026-11-13, Select pilot review; reproduced on raw UI
  SDK 0.1.0-beta.1): UI SDK's own `FieldLabel` activates the trigger, which opens the list, while
  its `SelectLabel` only focuses it. Accepted UI SDK behavior, not a defect: Glaze's legacy
  `FieldLabel` and an outside `<label for>` do the same, and `tests/foundations-form.spec.ts`
  expects the list open after the label click. No draft.
- **Superseded 2026-11-15: `oncePending` is gone.** #523 is patched in the repack Glaze installs
  (`@celados/ui-sdk-solid` 0.1.0-beta.2-celados.1: every UI SDK root renders in a scope of its
  own), so no styled root wraps itself; the pending-values cases on the production build still
  hold every root to it. The decision it replaces:
  **`oncePending` stays on every root with a controlled input, including where another scope
  already covers it** (2026-11-13, Select pilot review; production builds,
  `tests/storybook/pending-values.spec.ts`). The helper creates the root inside a scope it owns,
  after its controlled inputs have values, so a pending read in the root's body suspends that
  scope instead of rebuilding the app's component. Tested on its own: a minimal root that reads
  its input in its body renders with one subscription through the helper, and the same root
  without it rebuilds its editor (the spec's control). Removing the helper fails that case and
  Popover's; Select (its context provider) and Switch (the labelled row's `Show`) pass without it
  because each already has such a scope. A provider or `Show` is incidental and can move in a
  refactor, so the helper stays ([conventions §2](conventions.md#2-props-typing-and-the-gate)).
  The earlier report that the helper failed without Select's provider measured Solid 2's
  `ContextNotFoundError` from the parts' `useContext`, not a pending read.
- **Tab and panel `value` is `string`, as UI SDK types it; the root and the controller stay
  generic** (2026-11-13, [Tabs pilot](components/tabs.md#not-generic-below-the-root)). `Tabs<T>` and
  `createTabsController<T>()` infer `T` like UI SDK's (the props gate checks the instantiations
  and inference); `TabsTab` and `TabsPanel` take `value: string` because UI SDK's do. No local
  type bridge (a generic `TabsTab<T>`, a typed context, a cast helper) narrows them: that would
  retype upstream keys. A wider part type is an upstream request.
- **Links that look like tabs are route tabs or navigation, decided per call site**
  (2026-11-13, Tabs pilot review): route tabs when the links switch a region the page marks as
  the associated `TabsPanel` (UI SDK Route Tabs); otherwise navigation (`nav` links with
  `aria-current="page"`, or NavigationMenu), marked `kind: "manual"` in `map/<name>.json` and never
  converted mechanically. Rule: [conventions §10](conventions.md#route-tabs-or-navigation).
  `map.schema.json` gained the `manual` kind (a required note, no `rewrite`) for it.

- **Registries are per component; shared files are generated or the dispatcher's**
  (2026-11-14, harness before the bulk phase; every pilot merge behind another cost 30 to 60
  minutes of conflicts in the same lists). Each component owns `map/<name>.json`,
  `dom-contract/<name>.json`, its conformance contract (which runs itself), its hydration fixture
  and spec, its server-render cases, its pending-values cases and its record; collected by globs.
  The shared generated files are rebuilt by `bun run migration:regen` (on conflict: take either
  side, run it). Component PRs do not edit conventions, decisions, pitfalls or the plan; their
  record's Gaps go to the dispatcher ([conventions §0](conventions.md#0-per-component-files-shared-files-are-not-a-components)).
- **DOM vocabulary is per component** (2026-11-14; was Revisit, Tabs pilot review). A file off the
  ledger may select only on the test markers and the vocabulary of the components owning it
  (conventional paths and `files`) and of those they compose; the shared harness's files get
  every component's. The global vocabulary had let 14 unrebuilt files pass on attributes Switch,
  Tabs and Select introduced (`data-disabled`, `data-orientation`, `data-highlighted`, …); they
  are on the ledger now (286 → 300, then 298 as the hydration files left it). The shrink check
  allows a new line only for a file unchanged since the base. Self-tests in
  `scripts/migration-lints.test.mjs`.
- **Old Ark gates drop rebuilt exports by themselves** (2026-11-14; was Revisit, Tabs pilot
  review). `generate-machine-props-check.mjs` and `generate-native-props-check.mjs` skip every
  export a `map/` file lists, per export, and fail on an entry still naming one. The published
  lint's `no-setter-callback` (deleted before 1.0.0-beta.0) exempted rebuilt exports through a list from `map/`
  (Popover and Tabs had been left in its Ark list).
  Since 2026-11-14 they also drop a row of a rebuilt module whose export the module no longer
  has (`field#FieldRoot`, `accordion#AccordionGroup`; `scripts/old-gate-rows.mjs` reads the real
  exports); a missing export of a not-rebuilt module still fails.
- **Height exits are CSS on the panel height variable** (2026-11-14; was "Exits not yet
  measured"). A disclosure panel's enter and exit (Collapsible, Accordion) transition `height`
  on UI SDK's `--collapsible-panel-height` / `--accordion-panel-height`, which UI SDK sets to the
  content height while it animates (`auto` once open, `0px` closed); no JavaScript tween or
  measured height of Glaze's. Proven by the Collapsible and Accordion records
  ([components/collapsible.md](components/collapsible.md),
  [components/accordion.md](components/accordion.md)).
- **The legacy ledger counts couplings, not only paths** (2026-11-14; Collapsible PR #358 copied
  Ark-based disclosure into `thinking-steps.tsx`, already listed). A listed file's import
  specifiers reaching the old layer plus its old-layer DOM uses may not grow from the merge
  base; an export a rebuilt component keeps for a not-rebuilt one is marked `LEGACY` and holds
  its file on the ledger (Accordion PR #360's `accordionStyles` for the Ark Collapsible).

- **ScrollArea restores Fluid Functionalism's two hide lingers** (2026-11-14, ScrollArea PR
  #365, its Gap G1). The track hides on pointer leave at once plus a 160ms grace, and 600ms after
  scrolling stops, as the old component did; UI SDK has one `scrollHideDelay` for both, so the
  rebuild keeps the two lingers itself (experience, not mechanism).
- **Progress lands directly on a value from indeterminate** (2026-11-14, Progress PR #363
  review). The first value after the sweep shows at once, bar and ring, never a full ring that
  runs back; changes between values spring. Tested frame by frame
  (`tests/transition-frames.ts`, conventions §8 "State transitions").
- **Slider value lists are a Glaze snap layer on UI SDK** (2026-11-14, Slider PR #361). A
  slider over a list of values (any numbers, not a step) is UI SDK's slider on the list's
  indices with Glaze snapping and formatting; nothing is patched upstream.
- **No comparison with the old build** (2026-11-14, reverses the same day's "look acceptance is
  the baseline tool's table"). The pixel and size comparison against the Ark/Zag build, its
  0.5px tolerance and its per-component specs are removed: they made every fix round restore
  the old look instead of fixing defects. Look is judged against the design (conventions §8).
- **Loops and fades are tokens** (2026-11-14). `motion.loopDuration` (2s) and
  `motion.loopBreathDuration` (4s) for indeterminate indicators, slowed by the review tempo as
  the tiers are; `motion.colorFade` (80ms) for color, label and pill fades (Tabs' literal 80ms
  and Pagination's `fastExit × 4/3`, both the same FF `duration-80`). Computed values at 1× are
  unchanged; under the review tempo Pagination's label fade now keeps 80ms like every color
  fade instead of slowing 5×. A ratio is for a value near a token of its role (conventions §4).
- **Group-hosted controls take the engine's cancellable events in capture** (2026-11-14, Slider
  review). conventions §3.
- **UI SDK 0.1.0-beta.2** (2026-11-14, [upgrade](upgrade.md), branch
  `next-upgrade/ui-sdk-beta2`). `@ui-sdk/core` and `@ui-sdk/solid` pinned at 0.1.0-beta.2 (npm
  `beta`, published 2026-11-13; `latest` is still beta.1). A patch release; its release notes
  name three fixes:
  - core: a modal opened while another modal is open (`confirm()` from a button in a dialog) is
    no longer made inert by the one beneath (`popups/popup.js`).
  - core: with two cookies of one name, the preferences script reads the first, as the server
    does (`storage.js`).
  - solid: a `SelectTrigger` connected through `controller` outside its `Select`, inside a
    `Field`, takes the field's control id and label in the server HTML.

  Nothing renamed or added: no entry, part, prop, attribute or CSS variable changed; the shipped
  skill (`core/skills/ui-sdk`), `llms.txt` and the guides are byte-identical; the only docs change
  is three lines in `dialog.md`'s behavior list (a `confirm` over a modal dialog stays usable).
  No seam file was added or removed; the props gate, DOM contract and typecheck passed with no
  fallout. Every draft in [upstream](upstream) was reproduced again on raw UI SDK at beta.2 and
  still reproduces (exit-hook, a request, still applies); none is fixed, so no stand-in was
  removed. The four `known` checkPattern problems (Switch read-only, Popover trap-focus, Select's
  listbox Tab stop and real focus) were reproduced again and re-scoped to 0.1.0-beta.2. The
  statements in [next round](next-round.md#verified-2026-11-14) hold unchanged; one in
  discarded work was corrected (the number-input entry's types
  never exported `formatNumber`), and `FieldError` is still not a live region.

- **UI SDK 0.1.0-beta.7** (2026-11-17, [upgrade](upgrade.md), branch `upgrade/ui-sdk-beta7`).
  Through the repack at `0.1.0-beta.7-celados.1` (from `0.1.0-beta.2-celados.3`); beta.3 to
  beta.7 are patch releases with no renamed entry, part, prop, attribute or CSS variable. The
  docs change is additive (touch notes, a Tabs note that a panels-first layout needs
  `defaultValue` on the server, a Tooltip note that its label/description guess runs in the
  browser). Repack: the Select listbox name patch (#527) and the keyboard inset patch (#625) are
  dropped, fixed upstream; `rootScope` (#523, still open) is carried. Upstream now names the open
  listbox from the trigger's accessible name; a closed list is hidden and unnamed, so the Select
  contract asserts a closed select on the trigger's `aria-expanded`. Fixed and removed: the
  sheet-pending stand-in (#530; the checkbox-indicator one stays: #511 is closed, but the tick
  still runs twice without it); the `known` checkPattern entries for
  Switch read-only, Popover trap-focus, RadioGroup and SegmentedControl hidden radios, and Select's
  listbox Tab stop (#512–#516; the CheckboxGroup root is now checked itself). Re-scoped to
  0.1.0-beta.7 after reproducing: Select's real focus (accepted deviation), Command's Escape on an
  always-expanded list, and Rating's stop at the ends (the hidden-radio half fixed). Server HTML
  now right and asserted: Collapsible `aria-controls` (#517), Progress `aria-labelledby` (#524),
  Field error id (#520; `-description` is still named with no description, minor), an open Select
  claimed at hydration with no `SERVER_WRITE` (#529, added to the hydration fixture). Slider's
  `onValueChange` is typed `number` (#531; the props gate's calls follow). Tabs #533 was closed by
  documenting it; behavior unchanged.

- **UI SDK 0.1.0-beta.18 and Solid 2.0.4** (2026-11-27, [upgrade](upgrade.md), branches
  `chore/ui-sdk-beta18` and `chore/glaze-update`). Through the repack at `0.1.0-beta.18-celados.1`,
  still with no patch; Solid 2.0.4 with `@solidjs/babel-plugin` and `compiler` 2.0.3 and
  `signals` 2.0.4 (peer floor stays `^2.0.3`). No entry, part or prop renamed; the DOM contract
  gained Carousel's `--carousel-display` and `--carousel-item-progress` and the Tabs and Segmented
  Control indicators' `data-visible` (unused: Glaze's indicator has no size until measured). The
  props gate passed unchanged. Worth knowing: popups close with `anchor-hidden` when their anchor
  stops rendering; Escape in a filled Input with a Clear part clears it first; content and backdrop
  keep `data-ending-style` until both exits finish; Menu and Popover no longer leak closed
  submenus or unmounted content. Still reproducing, kept: the checkbox tick stand-in (#511;
  without it "starting promptly" fails 3 of 3) and the three conformance known problems
  (Select's real focus, Command's Escape, Rating's arrows), re-scoped to 0.1.0-beta.18. New minor
  defect: MenuItem with spread props reads its merged props untracked
  ([vercel-labs/ui#1388](https://github.com/vercel-labs/ui/issues/1388), allowlisted: it fires for
  Glaze's styled MenuItem and for any spread onto the primitive). Shipped together with the FF sync to 1f71664
  ([fluid-sync](../fluid-sync.md)) as 1.0.0-beta.12.

- **UI SDK repack 0.1.0-beta.18-celados.2** (2026-11-28). Beta.18's
  `renderElement` follows a changing `render`, so a part whose `render` arrives through merged props
  (a wrapper spreading two objects, as Glaze's styled `MenuTrigger` does) was made under two more
  memos on the client than on the server and never hydrated; downstream, signed-in pages lost their
  menu triggers. Patched in the repack (the static path while server-rendering or hydrating,
  [vercel-labs/ui#1427](https://github.com/vercel-labs/ui/issues/1427), draft
  [upstream/render-merged-props-hydration](upstream/render-merged-props-hydration.issue.md)); Glaze
  holds no workaround. The hydration fixture `render-triggers` hydrates Menu, Popover, Dialog and
  Tooltip triggers through function-form `render`, the gap that let it ship.

- **UI SDK repack 0.1.0-beta.18-celados.3** (2026-11-28). Beta.18's indicator
  watches `dir` on `list.ownerDocument.documentElement`; a list bound while still in Solid's
  template clone (late-bound rows in a `<For>`) has a document with no root, and binding threw
  `TypeError` (downstream: uncaught errors in a Segmented Control page test). Patched in core
  (the list's document once connected, else the global one, skipped without a root;
  [vercel-labs/ui#1431](https://github.com/vercel-labs/ui/issues/1431), draft
  [upstream/indicator-detached-document](upstream/indicator-detached-document.issue.md)). No
  Glaze reproduction: the late-bind path needs the downstream page; the repack asserts the patch.
- **UI SDK 0.1.0-beta.16** (2026-11-24, commit `bf951ea1`, recorded 2026-11-27). Through the repack
  at `0.1.0-beta.16-celados.1`, no patch; with harness 0.1.9 (Vite+ 1.8, tsrs 7.1.0-beta.tsrs4).
  Version-only DOM contract change; released as 1.0.0-beta.9.
- **UI SDK 0.1.0-beta.14** (2026-11-22, [upgrade](upgrade.md), branch `chore/ui-sdk-beta14`).
  Through the repack at `0.1.0-beta.14-celados.1`, still with no patch; Solid stays 2.0.3. Upstream
  changes are patch fixes only (agent bridge naming and cancellation, popup placement and exit,
  Toast and shortcut listeners, Trigger Menu, Command and Select search, tab scroll-into-view): no
  entry, part, attribute or CSS variable renamed or added (`ui-sdk-dom.json` changed only its
  version), and the props gate passed unchanged. Still reproducing on beta.14, kept: the checkbox
  tick stand-in (#511; without it the Checkbox spec's "starting promptly" fails) and the Command
  relay allowlist entries (#582; without them the full sweep reports one `EFFECT_RELAY_TEAR` and one
  `EFFECT_WRITES_OWN_SOURCE` in `fluid-command--controlled`). Re-scoped to 0.1.0-beta.14 after
  reproducing: Select's real focus, Command's Escape, Rating's stop at the ends. No tracked
  upstream issue changed state. Correction to the entry below: apps stay on rc.21 for a newer
  regression after rc.21, [solidjs/solid#5108](https://github.com/solidjs/solid/issues/5108)
  (open), so they keep Glaze 1.0.0-beta.6 until it is fixed.
- **UI SDK 0.1.0-beta.13 and Solid 2.0.3** (2026-11-20, [upgrade](upgrade.md), branch
  `chore/upgrade-ui-sdk-beta-13`). Through the repack at `0.1.0-beta.13-celados.1` (from
  `0.1.0-beta.7-celados.1`), which now has no patch: `rootScope` (#523) is dropped, fixed upstream
  in beta.12, and `pending-values` on the production build passes on raw UI SDK. UI SDK beta.11
  requires stable Solid 2, so Solid moves from rc.23 to 2.0.3 (peer floor `^2.0.3`); the
  freeze that held the floor at rc.21 (solidjs/solid#4965) is fixed in signals 2.0.1. No entry,
  part or CSS variable renamed or added; the docs change is additive (agents, `core.md`,
  `virtualFocus`, `inline`, `highlight()`, Pagination `disabled`, image cropper handles beside the
  selection). Absorbed: Pagination's own `disabled` replaced by UI SDK's (the props gate named it as
  an own key colliding with the primitive's; `map/pagination.json` updated; pages and steps now stay
  in the tab order, as UI SDK documents); a value-list Slider passes its default to UI SDK, since a
  form reset now leaves a controlled value with no default alone (beta.8). Fixed and removed: #522,
  #528 (its call added to `map/select.json`'s `generic.calls`), #572, #518 (closed by docs). Still
  reproducing, kept: the checkbox tick stand-in (#511; removing it fails the Checkbox spec), the
  Command relay allowlist entries (#582 is closed, but the sweep still sees it in
  `fluid-command--controlled`), Field's server `-description` (#520). Re-scoped to 0.1.0-beta.13
  after reproducing: Select's real focus, Command's Escape, Rating's stop at the ends. The
  hydration fixture page now declares UTF-8 (UI SDK keeps a token editor's server text since
  beta.9, so a page decoded in another charset showed it). New: `primitives/core` and
  `primitives/testing` ([primitives](../primitives.md)).

## Known and open

### Upstream behavior deviations (accepted)

UI SDK behavior that departs from a pattern or from the old component, adopted as UI SDK's
model. Each names its reference; a contract that meets it through `checkPattern` records a known
problem whose reason names the entry. No draft is filed.

- **Select moves real focus to the options** (UI SDK 0.1.0-beta.1, reproduced on raw UI SDK
  2026-11-13). The APG combobox pattern keeps DOM focus on the combobox and points
  `aria-activedescendant` at the active option
  ([APG combobox, keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/#keyboardinteraction));
  UI SDK's Select moves real focus from option to option while the list is open ("Arrow keys move
  focus through the items", select.md). It is a design choice, not a checker defect: UI SDK's
  combobox page notes that a touch screen reader can move real focus into the list, and the
  review cites UI SDK's pitfalls on iOS VoiceOver ignoring `aria-activedescendant` (not in the
  0.1.0-beta.1 docs shipped in `node_modules`). The Select contract records the checker's
  combobox rule as a known problem scoped to that rule, version and stories, with this entry as
  its reason, and asserts the documented focus behavior in its own scenarios.

### Upstream defects (drafted)

Each is reproduced on raw UI SDK or plain markup, drafted under `upstream/` and not filed; a
local stand-in, if any, is marked for removal with a pointer to its draft.

- **`checkPattern('switch')` requires Space to toggle a read-only switch** (UI SDK
  0.1.0-beta.1, reproduced on plain markup 2026-11-13). Draft:
  [upstream/checkpattern-readonly-switch.issue.md](upstream/checkpattern-readonly-switch.issue.md),
  not filed. The Switch contract records it as a known problem scoped to that rule, version
  and story, and asserts the documented read-only behavior separately.
- **`checkPattern('dialog')` requires `aria-modal` on `modal="trap-focus"`** (UI SDK
  0.1.0-beta.1, reproduced on plain markup 2026-11-13): the checker counts a focus trap as modal,
  while UI SDK documents trap-focus as leaving the page usable, so `aria-modal="true"` would be
  wrong. Draft:
  [upstream/checkpattern-trap-focus-aria-modal.issue.md](upstream/checkpattern-trap-focus-aria-modal.issue.md),
  not filed. The Popover contract records it as a known problem scoped to that rule, version and
  story; Glaze adds no `aria-modal`.
- **`checkPattern('listbox')` asks a combobox's popup list for its own Tab stop** (UI SDK
  0.1.0-beta.1, reproduced on raw UI SDK 2026-11-13): in a select-only combobox the trigger is the
  Tab stop and the options are `tabindex="-1"`. Draft:
  [upstream/checkpattern-listbox-tab-stop.issue.md](upstream/checkpattern-listbox-tab-stop.issue.md),
  not filed. The Select list contract records it as a known problem scoped to that rule, version
  and stories.
- **`multiple` Select with object values infers `T` as `Item | Item[]`** (UI SDK 0.1.0-beta.1,
  2026-11-13). Draft:
  [upstream/select-multiple-item-to-value-inference.issue.md](upstream/select-multiple-item-to-value-inference.issue.md),
  not filed. The props gate leaves that call out.
- **Select on the server** (UI SDK 0.1.0-beta.1, reproduced on raw UI SDK 2026-11-13):
  `SelectContent` logs Solid's `SERVER_WRITE`, and a list open by default is not claimed at
  hydration (its nodes are replaced). Draft:
  [upstream/select-ssr-open-content.issue.md](upstream/select-ssr-open-content.issue.md), not
  filed.
- **Select's listbox has no accessible name unless a `SelectLabel` names the trigger** (UI SDK
  0.1.0-beta.1, reproduced on raw UI SDK 2026-11-13 for a trigger named by `aria-label`, an outside
  `<label for>` and UI SDK's own `FieldLabel`). The content's `aria-labelledby` points at the
  trigger, which names a listbox nothing. Draft:
  [upstream/select-listbox-unnamed.issue.md](upstream/select-listbox-unnamed.issue.md), not filed.
  Filed as [#527](https://github.com/vercel-labs/ui/issues/527); since 2026-11-15 patched in the
  repack Glaze installs (`@celados/ui-sdk-core` 0.1.0-beta.2-celados.2), which replaced the
  styled layer's stand-in (`UPSTREAM-LISTBOX-NAME`); the contract requires the name on each route.
- **UI SDK registers `--available-height` and `--available-width` for the whole document** (UI
  SDK 0.1.0-beta.1, reproduced on its own unstyled Popover 2026-11-13): once a popup has mounted,
  open or not, neither inherits anywhere on the page. Draft, with the source location and a
  suggestion to namespace the names:
  [upstream/registered-popup-properties.issue.md](upstream/registered-popup-properties.issue.md),
  not filed. Until the last Zag popup is rebuilt, Zag positioners hand both down (see Settled).
- **UI SDK's Solid roots read controlled inputs in the component body**
  ([upstream/pending-controlled-input.issue.md](upstream/pending-controlled-input.issue.md),
  measured 2026-11-14 on raw `Popover` and `Switch`, development and production). A
  controlled input that is still pending rebuilds the app's component and never settles.
  Patched in the repack Glaze installs since 2026-11-15 (`@celados/ui-sdk-solid`
  0.1.0-beta.2-celados.1); `oncePending` is removed, and `tests/storybook/pending-values` has a
  case per controlled root.
- **Tabs' first selection writes the indicator's geometry before its direction** (UI SDK
  0.1.0-beta.1, reproduced three times each on raw `@ui-sdk/solid/tabs` with the docs' own CSS,
  automatic and manual, click and keys, 2026-11-13): the `--active-tab-*` variables change one task
  before `data-activation-direction` leaves `none`, so the documented
  `[data-activation-direction="none"] { transition: none }` makes the first move jump. Glaze's
  indicator does not key on `none` (unset variables already keep the first placement from
  sliding: measured on mount and across hydration). Draft:
  [upstream/tabs-indicator-first-move.issue.md](upstream/tabs-indicator-first-move.issue.md), not
  filed. Evidence: [Tabs pilot](components/tabs.md#indicator-verdict).
- **Tabs without a default, panels before the list: the server renders no panel** (UI SDK
  0.1.0-beta.1, reproduced twice with `checkServer` and on two server renders, 2026-11-13). The
  first tab is selected in the server HTML and the client adds the panel at hydration. With
  `value` or `defaultValue` the server HTML is right in either order. Glaze's stories and the
  hydration fixture's other cases set one; `tests/ssr/hydration` records the gap so it fails once
  upstream fixes it. Draft:
  [upstream/tabs-server-default.issue.md](upstream/tabs-server-default.issue.md), not filed.

- **A sheet is shown in place, in the page's flow, while UI SDK loads its sheet code** (UI SDK
  0.1.0-beta.1, reproduced on raw `@ui-sdk/solid/select` 2026-11-14 with the module held back
  400ms: the list visible, its viewport not a popover, the next paragraph pushed down 48px).
  Draft: [upstream/sheet-shown-before-presented.issue.md](upstream/sheet-shown-before-presented.issue.md),
  not filed. Filed as [#530](https://github.com/vercel-labs/ui/issues/530); fixed in 0.1.0-beta.7
  (UI SDK keeps the content `hidden` until the sheet code loads), and the stand-in
  (`UPSTREAM-SHEET-PENDING`) is removed.

### Deferred requirements

- **The sliding list highlight** (2026-11-13, Select pilot review; built 2026-11-15). The
  highlight that slides between rows (the old `attachFluidMenu` layer) is part of the visual
  baseline. It is built once, as the public `attachFluidHover` (`@celados/glaze/motion/fluid-hover`)
  with two options for rows another layer renders: `rows` (a selector; matches are numbered in
  document order) and `follow` (a row attribute, `data-highlighted`, that lights the row). The
  pointer and the behavior layer's highlight therefore move one surface, which springs on `fast`
  (FF's rule: the row under the pointer, `nearest: false`). JavaScript, not CSS anchor positioning:
  the surface must spring between rows and fade in fresh after empty space, which CSS cannot do.
  Each component's style function has a `highlight` part, and the rows draw no hover fill of their
  own. Used by Select, Combobox and Listbox (following `data-highlighted`), and by Tabs, the
  NavigationMenu bar and panels, Pagination, the Carousel indicators and the Breadcrumb trail
  (pointer and DOM focus), and Menu (following `data-highlighted`; context menus, Menubar menus
  and submenus too, each submenu's list owning its own rows through `data-fluid-hover-list`),
  and TriggerMenu, whose rows are Menu's. Since 2026-12-17 (#428) the surface springs on the Web
  Animations API with the `fast` tier's CSS spring tokens (`fastSpringDuration`,
  `fastSpringEasing`, themed with `motionTheme()`), so a list pulls in no animation library; an
  interrupted move starts from where the surface is painted. A list without a box (a bar under
  `display: none`) is measured once it has one, not retried every frame, and a NavigationMenu
  panel kept mounted while closed attaches its hover when it first opens.

### Other open items

- **`aria-valuenow` precision for list sliders** (2026-11-14, Slider PR #361,
  [record](components/slider.md#the-value-list-r9)). A thumb's `aria-valuenow` is its native
  range input's value, which the browser holds as a decimal of 15 significant digits, so a list
  entry such as `1 / 3` is announced to that precision; the formatted entry is in
  `aria-valuetext`. Whether to round, and to what, is open.
- **Meter and a styled Separator are gap components** (2026-11-14, Progress record Gaps). Glaze
  has neither as a styled component; both are scheduled in plan §6 Phase 4 with a size in §7.3.

- **Upstream exit hook.** A request is drafted in
  [upstream/exit-hook.issue.md](upstream/exit-hook.issue.md) and not filed. It matters only
  if a design requirement needs a JavaScript-driven exit.
- **The legacy ledger is the progress baseline: 301 files, 115 of them importing the Ark/Zag
  layer** (2026-11-13, after the Switch and Popover pilots were integrated; 307 before Popover's
  rows). After the Select pilot: 294 files, 114 importers; after the Tabs pilot, 293 and 114; with both on `next`: 286 files, 113 importers. The per-component vocabulary (2026-11-14) lists 14 unrebuilt files the global one had let pass, and the hydration split took two off: 298 files, 113 importers. Each rebuilt component reports the new count. The shrink check runs once `next` carries
  the ledger; until this branch lands, `lint-legacy-ledger` notes that `origin/next` has none.
- **Escape in a UI SDK popup inside the Zag modal Dialog also closes the Dialog** (Select and
  Popover, 2026-11-13). `test.fixme` in `select.spec.ts`; ends when Dialog is rebuilt.
- **A text `style` beside a dynamic recipe** (2026-11-13): an app style given as text stays text,
  so when a recipe value changes Solid rewrites the whole inline style and drops UI SDK's inline
  position on a popup (measured on Popover; raw UI SDK with a changing text style does the same).
  Object and function forms are unaffected. Documented on `withStyleX` and Popover's `styles`; no
  fix without parsing CSS. A development build warns once
  (`tests/storybook/style-merge-text.spec.ts`).
- **`drag-and-drop.spec` "a list row reorders by dragging its handle onto another row" timed out
  once** (2026-11-13) in a whole-suite run under load. Five isolated runs pass on this branch and
  on its base. Cause unknown; investigate if it recurs. Looked at again 2026-11-14: no cheap cause
  found, not changed (the file is on the ledger, unchanged since the base).
- **`thinking-steps.spec` "streaming: pending steps are absent…" was timing-dependent; fixed**
  (2026-11-14): the story fires its first step 400ms after mount, and the test's opening "no step
  yet" assertion raced `openStory` (under load the first step was already in). The opening
  snapshot is gone; one step shown of five, the next due at 1.8s, shows the pending ones are
  absent. Four repeated runs pass on the dev server.
- **Tablists without panels at call sites the Tabs pilot touched: pre-existing semantic debt**
  (2026-11-13, Tabs pilot review). They were tablists without panels before the pilot (Ark
  `Tabs` without `TabPanel`) and the pilot changed only their API; each is really a filter, a
  value choice or a view switch, so a tablist whose tabs control no panel is the wrong role.
  Not fixed here (scope); each is decided per call site by the rule in
  [conventions §10](conventions.md#route-tabs-or-navigation) or becomes a SegmentedControl or
  radio group when its migration comes:
  `examples/studio/src/pages/project.tsx` ("Project views", a view switch),
  `examples/studio/src/pages/inbox.tsx` ("Inbox filter"),
  `examples/studio/src/pages/archive.tsx` ("Archive", a list filter),
  `examples/studio/src/picker.tsx` (a value choice),
  `patterns/blocks/prediction-market/index.tsx` ("Order mode" and the outcome choice),
  `src/components/command-menu.tsx` ("Filter results", in the library),
  `stories/foundations/color.stories.tsx` ("Accent tabs", a color demo).
  `stories/previews/pending-values-probe.tsx` is a test probe of the pending read and stays.
- **Exits not yet measured:** dialog and drawer (backdrop, swipe), tooltip, and width exits.
  Covered by the pilots.

- **Lightning CSS 1.33 mis-minifies animations when a build sets no targets**
  ([parcel-bundler/lightningcss#1369](https://github.com/parcel-bundler/lightningcss/issues/1369),
  verified locally 2026-11-13). Three forms, all relevant now that motion moves to CSS:
  `animation: …` followed by `animation-timeline` is folded into an invalid shorthand and the
  browser drops it; `animation-timeline: none` is folded and read as a fill mode; an
  `animation` shorthand with no name becomes `animation: none`. Rules for Glaze's CSS: never
  pair the `animation` shorthand with `animation-timeline` (write name, duration, timing
  function and fill mode as longhands; adding the remaining longhands makes the minifier
  rebuild the shorthand and fold again), and always name the animation in a shorthand. A
  `var()` inside the shorthand also prevents the fold. `scripts/generate-reveal.mjs` now fails
  if a timeline does not survive minification. StyleX output is not affected: it emits
  longhands in separate rules.
  The fix is on `next` only. `main` (0.33.x) still ships the broken hero leave rule; it is
  not fatal and is left as is by decision (2026-11-13). Consumers get the fix when they move
  to the `next` line.

## Revisit

- **The legacy ledger's count is not a completeness measure** (2026-11-13, Tabs pilot review): it
  counts files that still mention the old vocabulary or select outside their owners' contract,
  not how much of the migration is done. It is reported, not used as a progress percentage.
