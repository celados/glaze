---
type: Playbook
title: Maintaining Glaze components
description: Source fidelity and verification rules that remain relevant after initial implementation.
---

# Change a component

Read [architecture](architecture.md), the component's pinned [source](provenance.md), its
real preview and focused tests. Distinguish beUI ports from native additions through the
inventories. Use the established Glaze visual language. When a task explicitly requests
source fidelity, compare dimensions, composition and motion against that source by
reading it (there is no reference build to run; Fluid Functionalism is the design baseline,
not a verification target).
Independent improvements are expected; record non-obvious decisions with a reason.

Treat similar appearance as a starting point, not capability evidence. Drag/inertia,
nested presence, live form DOM and asynchronous content may need independent studies.
Keep shared abstractions justified by concrete consumers. Source-derived work retains the
upstream MIT notice and provenance.

# Verify at the affected boundary

Use the commands in [package.json](../package.json) and the Vite Task graph in
[tooling/tasks.ts](../tooling/tasks.ts) (`bunx vp run check`, `bunx vp run test:ssr`). Run typecheck, build and relevant
browser checks ([Browser](storybook.md#browser)): `bun run test:affected` runs the e2e your branch can affect
([affected e2e](storybook.md#affected-e2e)); a
focused spec is `bun run test <path>`. Exercise applicable pointer, keyboard, focus, touch,
reduced-motion, resize, interruption, disabled/cancel and unmount cases. Shared API, export,
style or dependency changes also run `verify:consumers` and `verify:start-consumer` against
packed artifacts.

Glaze ships TypeScript source, so every consumer type-checks it under its own compiler
options. The repo and the packed consumers use the
strictest options the downstream apps set (`noUnusedLocals`, `noUnusedParameters`,
`noFallthroughCasesInSwitch`, `noUncheckedSideEffectImports`); keep them on, and do not
silence a finding in shipped source with `@ts-ignore` or `@ts-nocheck`.

Pushes to `main` run no CI: a release tag runs the full CI on its commit before publishing
([CI](storybook.md#ci)), so checking a change is its author's job, at the boundary above. CI
retries a failed test once and reports retried passes as flaky without failing. A new flaky test in the summary is a bug to
fix, not noise: make the wait deterministic, or tag it `@flaky` with the race in a comment
([flaky tests](storybook.md#flaky-tests)).

Hydration regressions are guarded at two layers without per-commit CI: `lint:hydration-coverage`
([`scripts/lint-hydration-coverage.mjs`](../scripts/lint-hydration-coverage.mjs), part of
`bunx vp run check`) fails whenever an exported `src/components/*` module has no hydration fixture
under `tests/ssr/hydration/components/` (rendering its conditional look props) and no reasoned
entry in `EXEMPT`, while the nightly site workflow
([`.github/workflows/site.yml`](../.github/workflows/site.yml)) runs `bun run test:ssr:hydration`
before deploying whenever `main` changed so regressions surface daily rather than at release time.

Screenshots prove a static state; motion also needs intermediate behavior and an
interactive preview. Keep measured results tied to the tested inputs or revision.
Automated checks do not establish human visual acceptance.

Concurrent Playwright runs need separate output directories; shared `test-results` can
corrupt traces and produce false failures. Preserve framework graph checks: vanilla has
no Solid, and Solid has one core/renderer pair.

For source-derived style changes, review the affected component's stories in Storybook
([storybook](storybook.md)) in every state, theme and density, including focus and other
states a default render does not show. Add a story for a state that has none. Upstream
appearance is a design baseline, not a requirement: review changes against Glaze's own
intent.

## Solid diagnostics sweep

Solid's dev runtime names reactivity defects with stable codes (`STRICT_READ_UNTRACKED`,
`EFFECT_RELAY_TEAR`, `UNSTABLE_LIST_IDENTITY`, `UNSTABLE_MEMO_OUTPUT`,
`EFFECT_WRITES_OWN_SOURCE`, ...); the production build prints none, so the Storybook specs
(which run against the build in CI) never see them. `bun run test:diagnostics`
(`tests/diagnostics/solid-sweep.spec.ts`, config `tooling/diagnostics/`) starts Storybook dev,
loads every story in index order on four pages, drives each with light interaction (hover and
click the first ten controls, type into fields, arrow keys, Escape) and fails on any code. The
failure lists each code and source site with the stories that print it.

The StyleX dev server's report runs through the same sweep, as `STYLEX_TWO_RESULTS`: an element
carries two `stylex.props()` results that set one property, so which one wins hangs on the order
of the sheet. It is a component joining the `class` it was given to its own. Pass StyleX styles
through the part's `styles` prop, which merges them after Glaze's.

The same pass uses `@celados/harness/browser` to check **resource lifetime**. The probe
runs before the dev iframe's modules load. It inspects animations on load and after
interaction, including missing pseudo-element boxes (#438). Dev URLs identify calls
from `src/` and `patterns/`. When a resource needs checking at teardown, the test switches
stories in place and waits for the original root to detach before checking cleanup.
A real ThinkingIndicator story proves the probe sees work in this build. Shared probe
calibration lives in Harness.

Gate a pseudo-element's animation name with the state that draws it. Unmount a hidden
spinner or end its fade with `display: none`. On cleanup, cancel timers and animation
frames, release global listeners and observers, and restore page scroll and interaction
state. The sweep samples rendered states and cannot establish garbage collection.

A full unfiltered, unsharded run writes `.scratch/harness-browser.json` for
`harness doctor`. A run that completes no stories or a full sweep observing no resources
fails. The per-run report in `test-results/` includes counts for filtered and sharded
runs too.

- `bun run test:diagnostics:load` loads without interacting (`GLAZE_SWEEP=load`);
  `GLAZE_SWEEP_ONLY=<regex over story ids>` runs a subset; `GLAZE_STORYBOOK_URL` targets a
  server that is already running.
- CI (`diagnostics` job of `ci.yml`) runs the full interaction mode in two shards
  (`GLAZE_SWEEP_SHARD=i/2`) on release and manual CI runs.
- A story loads within 20s, or within 120s when tagged `heavy` (`tags: ['heavy']`: a measurement
  probe of hundreds of cases, such as the region oracle; the native-scrollbar sweep honors it too).
  A timeout is a page error, so tag the probe rather than raising the budget for every story.
- Wall-clock budgets (`HOT_SCOPE_TIME`) are printed, not gated: they compare compute time with
  a budget, and a shared CI pod trips them at different sites from run to run. Every other code
  is deterministic and fails the sweep. The sweep never retries: a second pass would outlast
  the CI job and hide what the first one found.
- Fix the cause: read reactive values in tracking scopes (an effect's compute half, not its
  callback; `untrack` states a deliberate snapshot), derive instead of relaying through an
  effect (`createSignal(fn)` for state a source resets, `createMemo` for a boolean that
  gates a spread), key `<For>` rows by a stable field. [`tests/diagnostics/allowlist.ts`](../tests/diagnostics/allowlist.ts)
  is for the cost of measuring only, one reason per entry; a diagnostic that is wrong is
  reported upstream, with a pure-Solid repro, before it is listed.

# Evidence and release

Keep pending, implemented and verified states meaningful.

Read the registry before claiming a release.

Use the [publishing workflow](publishing.md) for automatic version releases, manual
package and Storybook publication and partial-failure recovery.
