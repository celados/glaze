---
type: Playbook
title: Translating a bklit chart from React to Solid 2
status: active
description: >
  The rules and tools for porting one chart family of bklit-tanstack-charts into Glaze's chart
  layers, settled on AreaChart and LineChart (oracle-green). What a dispatched porter reads first.
when: >
  Before porting a chart family from bklit-tanstack-charts into Glaze (or explicitly re-checking a
  family's parity with the reference). Not for maintaining or upgrading a ported chart: see
  docs/charts/README.md.
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-30T19:30:00+08:00 }
---

# Done means the oracle is green

These rules apply to a **port**. A change to an already ported chart that is not a port (a fix, an
upgrade, a deliberate departure from the reference) is checked by its stories and tests and does not
run the oracle: [charts README](README.md).

`bun run chart:oracle <case-prefix>` must print `ok` for every case, light and dark, twice in a
row. It compares the migrated React chart (the reference, running in the showcase clone) with the
Glaze story: settled-frame pixels, per-frame motion of the probed parts, host attributes. Read a
failure with `bun scripts/chart-oracle/show-trace.mjs <case> <theme> <trace> <part>` and the
`diff-*.png` next to `.scratch/chart-oracle/<case>/<theme>/report.json` (red = differing pixels,
yellow = anti-aliasing only). Never loosen `scripts/chart-oracle/compare.mjs` tolerances; never add
an `accepted` entry without the lead's agreement. The plan and layers: [port-plan](port-plan.md).

Self-check the harness on a new case first: `bun run chart:oracle <case> --self` (reference vs
itself) must be green; if not, the case is nondeterministic (fix the steps, not the tolerance).
Definition of done for a new family also includes `bun run verify:consumers` (packs the tarball and typechecks, builds and renders the charts in isolated consumers).

## Sharded whole runs

A whole run (`bun run chart:oracle`, every case, both themes) takes about 50 minutes serially. The
same run split across three machines takes about a third of that and counts the same:

1. Push the commit, then `bun run chart:oracle:shard dispatch 3` on the dispatcher. It names a
   run (`<sha8>-<stamp>`, recorded in `.scratch/chart-oracle/runs/`) and prints one shell command
   per shard. `--weights` inside them balances the shards by the last complete run's per-pair
   durations (`.scratch/chart-oracle/durations.json` in the main checkout); without that file the
   split is round-robin in case order. The split is a pure function of the cases, the shard count
   and the weights on the command line, so every machine computes the same one.
2. Run each command on one machine, in the foreground, from its main checkout (about 17 minutes).
   The command detaches the reused worktree `.agents/worktrees/oracle-runner` at the SHA, runs `bun run worktree:setup` and `bun run chart:oracle:doctor --fix`, then
   `chart:oracle --shard i/n --weights <w> --run <id>`, which pushes its summary to
   `refs/chart-oracle/<id>/<i>` on origin (exit 3 when the push fails). One oracle run per machine at a
   time: the doctor refuses a second one, which loads the machine into `never settled`.
3. `bun run chart:oracle:shard collect <id>` fetches the published summaries and exits 0 only for
   one green whole run. It fails on a missing or repeated shard, a shard count other than the
   dispatched one, a SHA, plan or run mismatch, a dirty, narrowed or `--self` shard, a pair run
   twice or never, and any failing pair. Once the run is complete (green or not) it deletes the
   run's refs; an incomplete run stays for the next collect, and `drop <id>` deletes an abandoned
   one. Collecting on another machine than the dispatcher needs `--sha <sha>`. `--compare <serial
   summary>` also lists pairs whose verdict differs from a serial run, and fails unless that run is
   a clean serial whole run on the same commit. `merge <files...>` does the same for summaries held
   in files (bare JSON, or a log whose last line is its only `CHART-ORACLE-SUMMARY` line).

A shard's ref is written once (no force push): rerunning a single shard into a run is refused, so a
failed run is rerun whole with a new `dispatch`. The runner command refuses to start while another
oracle run is active on the machine, stops the runner worktree's previous Storybook before
`worktree:setup` clears its caches, and refuses a runner worktree that is not clean.

`bun run chart:oracle:doctor [--fix]` is the machine preflight: its own worktree, dependencies, a
real `pnpm` (Homebrew; a `bun add -g pnpm` shim fails with ENOEXEC), Playwright's Chromium, the
reference showcase, no other oracle run, origin reachable. The showcase is cloned and installed once
per machine into the main checkout's `.scratch/`; an install counts only when it finished (a
marker in its `node_modules`), and it runs with `--config.strict-dep-builds=false` because the
pinned showcase leaves sharp's build approval unanswered.

A sharded whole run counts as one whole run only when every shard ran the same SHA, clean, with the
guards on (no `--self`, no case or theme narrowing; the static-probe guard has no switch). "Green
twice in a row" still means two consecutive green whole runs, sharded or serial. A failed shard is
rerun as a whole sharded run, never by rerunning only the failed shard. A shard with no pairs is an
error (exit 2), not a pass. A case that throws is a failing pair (`exception: ...`); the shard runs
on and still prints its summary. A shard whose HEAD moved or tree changed during the run reports
`dirty` and does not count.

# Where files go (scripts/chart-port/copy.mjs decides)

| Source (`migrated/charts/...`)                                                                                    | Glaze                                | Notes                                               |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| `kit/**`, `<family>/**` pure TS                                                                                   | `src/charts/**` (same relative path) | The chart kit (internal until Phase 3).             |
| `kit/**`, `<family>/**` importing React                                                                           | `src/charts/**`                      | Translated in place (rules below).                  |
| `kit/motion/*`, hover overlay, tooltip motion, entrance origin, host writes, band spring                          | `src/motion/chart/**`                | Framework-neutral: never import Solid.              |
| `<name>-chart.tsx` (top level)                                                                                    | `src/components/<name>-chart.tsx`    | The public component: data props -> table -> shell. |
| `styles.css`                                                                                                      | `src/chart.css` (done)               | Ported whole; `bkm` -> `gc`.                        |
| `read-children`, `role`, `carrier-*`, `stable-children`, `children.ts`, `use-hydrating`, `use-sanitized-id`, `cn` | dropped / replaced                   | See `DROPPED` and `REPLACED` in copy.mjs.           |

```sh
bun scripts/chart-port/copy.mjs <family>-chart.tsx <family>/definition.ts --closure   # copies what is missing
bun scripts/chart-port/move.mjs <from> <to>                                           # moves a module, fixes importers
bun scripts/chart-port/react-to-solid.mjs <file> [--stable a,b]                        # mechanical first pass
```

A copied React file starts with `// @ts-nocheck -- PORT:` and `// PORT: React -> Solid 2`; remove
both when it is translated. The first pass rewrites `useRef`, `useCallback`, `useMemo(fn, [])` and
effects whose deps are refs into `onSettled`; it marks everything else `PORT:`. Check what it did:
an apostrophe in a comment once broke its argument split (fixed), so read the diff.

Already ported and shared (reuse, never copy again): `charts/table.ts`, `charts/style.ts`,
`charts/rows.ts`, `charts/resource-ids.ts`, `charts/theme.ts`, `charts/types.ts`,
`charts/gradients.ts`, `charts/cartesian/*` (definition, series, axes, grid, overlays, host-style,
loading, plot-size, features, cartesian-chart, time-series-*), `charts/entrance/reveal-arm.ts`,
`charts/keyboard-hold.ts`, `charts/touch-focus.ts`, `charts/cartesian/drag-select.ts`,
`charts/tooltip/*`, `charts/loading-label.tsx`, `motion/chart/**`, `motion/chart/config.ts`.
Polar batch: `charts/polar/*` (hover source, annulus focus, dim CSS, center stat), `charts/size/*` (fluid width on bklit's
ParentSize chain), `charts/entrance/entrance-align.ts`, `charts/number-flow.tsx` (the `number-flow` web component bound to
Solid), `charts/resource-host.tsx`, `charts/layer/*`, `motion/chart/enter-transition.ts`.
`charts/tooltip/*`, `charts/loading-label.tsx`, `motion/chart/**`, `motion/chart/config.ts`,
`charts/loading/*`, `charts/pattern/*`, `charts/resource-host.tsx`, `charts/cartesian/{use-brush,loading-sweep-overlays,background-resources,reference-area-resources,layer-types}`.
Heatmap/funnel batch: `charts/pattern/*` (Solid pattern presets and tiles).

# React -> Solid 2

Load the `solid2` skill first (`~/.agents/.skills/celados/agents/solid2/SKILL.md`, then
`node_modules/solid-js/skills/solid-2.0/SKILL.md`). The component body runs once.

| React                                                                                 | Solid 2 (as done in `charts/cartesian/cartesian-chart.tsx`)                                                                                         |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useRef(x)`                                                                           | `let x` or `{ current: x }` (keep `{ current }` when a kit function takes a ref object)                                                             |
| `containerRef` on a host div                                                          | `let host: HTMLDivElement \| undefined` + `ref={(el) => { host = el }}`; pass `{ get current() { return host ?? null } }` or `() => host`           |
| `useCallback(fn, deps)`                                                               | `fn`                                                                                                                                                |
| `useMemo(fn, deps)`                                                                   | `createMemo(fn)` when it reads props or memos, a plain value when it does not; give `equals` when React keyed it on content (`JSON.stringify` deps) |
| `useState` + "adjust state while rendering" (`if (prev !== x) setState(...)`)         | a writable memo: `createSignal((prev) => derive(input(), prev))`, written by timers/handlers (`createLoadingPhase`, `createDataUpdateStep`)         |
| `useEffect(fn, [stable refs])`                                                        | `onSettled(() => { ...; return cleanup })`                                                                                                          |
| `useEffect(fn, [reactive])`                                                           | `createEffect(() => deps(), (value, prev) => { ...; return cleanup })`; compute tracks, apply does the work                                         |
| `useLayoutEffect` writing the host after mount                                        | `onSettled`                                                                                                                                         |
| `useSyncExternalStore(store)`                                                         | a signal; a plain store object read in callbacks stays a plain object (`createPlotStore`)                                                           |
| "assigned every render" ref trampolines (`publishRef.current = ...`)                  | a plain function that reads the latest memos with `untrack(memo)` when called from the draw                                                         |
| `key={x}` remount                                                                     | `<Show when={x()} keyed>`                                                                                                                           |
| `React.Children` / carriers / `propsFor(table, role)`                                 | the component builds the table from data props (`cartesianTable`, `tableOf`); builders keep calling `propsFor`                                      |
| context to pass values down inside a chart                                            | arguments                                                                                                                                           |
| `useLayoutEffect(() => setMounted(true), [])` (mount the chart after the host)        | `useIsClient()` (`charts/size/use-is-client.ts`), `<Show when={mounted()}>`                                                                         |
| `key={replayKey}` on a string that may be `""`                                        | a memo of `{ key }` with `equals` on the key, `<Show when={replay()} keyed>`: `""` is falsy, a keyed `Show` on the string would render nothing      |
| a `useRenderStart` ref / `<EntranceAlign>` leaf                                       | `alignEntrance(host, origins, renderStart?)` called in the gate that mounts the chart, before the chart is created                                  |
| a carrier whose child is a render function (`<PieCenter>{(hovered) => ...}`)          | a data prop with a `render` function (`center={{ render }}`); the stat itself is a Solid component                                                  |
| public context (`useChart`, custom children)                                          | not ported yet; a later render-prop API                                                                                                             |
| inline style objects (`{ minWidth: 140 }`)                                            | `cssOf({...})` from `charts/style.ts` (camelCase -> kebab, numbers -> px); Solid never appends `px`                                                 |
| `className`                                                                           | `class`                                                                                                                                             |
| `createPortal` / tooltip leaf store                                                   | `<Chart renderTooltipBody>` (primitives/chart.tsx)                                                                                                  |
| React                                                                                 | Solid 2 (as done in `charts/cartesian/cartesian-chart.tsx`)                                                                                         |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useRef(x)`                                                                           | `let x` or `{ current: x }` (keep `{ current }` when a kit function takes a ref object)                                                             |
| `containerRef` on a host div                                                          | `let host: HTMLDivElement \| undefined` + `ref={(el) => { host = el }}`; pass `{ get current() { return host ?? null } }` or `() => host`           |
| `useCallback(fn, deps)`                                                               | `fn`                                                                                                                                                |
| `useMemo(fn, deps)`                                                                   | `createMemo(fn)` when it reads props or memos, a plain value when it does not; give `equals` when React keyed it on content (`JSON.stringify` deps) |
| `useState` + "adjust state while rendering" (`if (prev !== x) setState(...)`)         | a writable memo: `createSignal((prev) => derive(input(), prev))`, written by timers/handlers (`createLoadingPhase`, `createDataUpdateStep`)         |
| `useEffect(fn, [stable refs])`                                                        | `onSettled(() => { ...; return cleanup })`                                                                                                          |
| `useEffect(fn, [reactive])`                                                           | `createEffect(() => deps(), (value, prev) => { ...; return cleanup })`; compute tracks, apply does the work                                         |
| `useLayoutEffect` writing the host after mount                                        | `onSettled`                                                                                                                                         |
| `useSyncExternalStore(store)`                                                         | a signal; a plain store object read in callbacks stays a plain object (`createPlotStore`)                                                           |
| "assigned every render" ref trampolines (`publishRef.current = ...`)                  | a plain function that reads the latest memos with `untrack(memo)` when called from the draw                                                         |
| `key={x}` remount                                                                     | `<Show when={x()} keyed>`                                                                                                                           |
| `React.Children` / carriers / `propsFor(table, role)`                                 | the component builds the table from data props (`cartesianTable`, `tableOf`); builders keep calling `propsFor`                                      |
| context to pass values down inside a chart                                            | arguments                                                                                                                                           |
| public context (`useChart`, custom children)                                          | not ported yet; a later render-prop API (`focus-layer`, `chart-context*`, `context-bridge` wait for it)                                             |
| a provider that shares one value between siblings (`ChartLegendHoverProvider`)        | a controlled prop on the chart (`legendHover`) and on the sibling (`ChartLegend` `hoveredIndex` / `onHover`), written by the page's own signal      |
| a React element tree rewritten after render (`scopeResourceIds`, `translatePatterns`) | pass the scoped id (`scopedResourceId`) and the transform to the builder; never walk rendered nodes (the server renders strings, not elements)      |
| inline style objects (`{ minWidth: 140 }`)                                            | `cssOf({...})` from `charts/style.ts` (camelCase -> kebab, numbers -> px); Solid never appends `px`                                                 |
| `className`                                                                           | `class`                                                                                                                                             |
| `createPortal` / tooltip leaf store                                                   | `<Chart renderTooltipBody>` (primitives/chart.tsx)                                                                                                  |

Traps already paid for:

- A memo created before the memo it reads gets a stale stub forever: create in dependency order
  (phase -> flags -> series), or read the later one lazily through a getter.
- Never write signals in a memo or an effect compute; the draw callback (`onBuilt`) and timers may.
- The server never writes: a draw callback runs inside `<Chart>`'s prerender on the server too, so its writes are
  client-only (`if (!isServer)`) and the server reads the store the draw filled (`plotBoxOf(plot.get())`); an external
  store's `subscribe` is skipped on the server (`useOverlayStore`).
- The TanStack host remounts a custom layer on every size change (a resize, the hydration mount, a full-page capture):
  a layer's first render is not the chart's entrance. Gate an entrance on the chart's own intro state
  (`createSectorLayer(feed, renderStart, introRef)`), or a resize replays it from its seeds.
- Server and client render the same tree: no `{isServer && <el/>}`. Markup an imperative updater owns after mount is
  `innerHTML` on an element both sides render (hydration keeps the server's, `GuidePaintHost`).
- `onSettled(() => setX(false))` returns a boolean: wrap the body in braces.
- `light-dark()` tokens follow `color-scheme`: a story must render under Glaze's theme
  (`globals=theme:dark`), the oracle already passes it.
- `chart.css` only declares the dark `--gc-*` aliases (foreground, border, ...) under `.dark`, which Glaze never sets: they are declared as `light-dark()` pairs in
  `chartStyles` (`src/styles/chart.stylex.ts`). A new `--gc-*` token goes there too, or the dark oracle shows light-theme text and borders.
- A callback that an effect calls and that reads signals (a hover mirror's `applyHover`) logs STRICT_READ_UNTRACKED: read them inside `untrack`.
- A reference that is unsettled (`reference never settled`) in a run on a loaded machine and settles alone is machine load: run the case alone before changing anything.
- A polar chart or a gauge has no `data-bkm-kit` host, which the oracle looks for: the reference file and the story wrap the chart in a
  `data-bkm-kit` / `data-gc-kit` div (same box on both sides) and the hover points are fractions of that wrapper. The host-attribute contract then
  only covers the wrapper; the traces of the hover parts and the settled frames carry the rest.
- A chart centred on the pixel grid can have one anti-aliased rim pixel that flips between two captures of the reference itself (the pie at 280px
  in an 800px box), and `settle` compares captures byte for byte, so the case never settles: give the wrapper a 3px left padding
  (`box-sizing: border-box`) on both sides to move the chart half a pixel, and fold that into the hover points. Check with `--self` first.
  The radar's SVG label glyphs flicker the same way at 3px (a pixel at the top spoke; probe: consecutive `box.screenshot`s of an idle page): it uses 4px.
  The rings flicker at every padding tried (3 to 10px) in some state (a rim pixel at 3 o'clock, or a glyph of the centre label): a run of `ring-default` can fail `reference never settled` alone; rerun it before changing anything.
  Probe a new family's wrapper padding (a few values) on an idle page before writing its cases.
- The first-load entrance cannot be traced: a trace starts when the page has loaded, and the reference's own entrance start varies with that
  moment (`--self` fails). Cover an entrance with its settled frame and trace value updates.
- One memo per flag: a memo that reads a whole object (`flagsMemo().chartLoading`) re-runs whenever any field of the new object changes, so a derived list (`series`)
  gets a new identity and a deps-compared step (`createDataUpdateStep`) resets. `createMemo(() => flags().chartLoading)` per flag, as React's booleans were.
- Effects of one flush run in creation order, and the draw (the `Chart` effect) is one of them: a phase effect that reads what a draw published (`yTween`) sees the previous build.
  Read it in a microtask after the flush, and latch it (set by the draw, cleared by the reader): the glide build that follows the snap build overwrites a "latest build" value.
- React's state update from a draw callback landed after the frame; a signal write lands in the same flush. A step that must build one frame after another
  (`settle` -> glide) writes from `requestAnimationFrame`, or the motion starts a frame early on the Solid side.
- The first draw runs while `<Chart>` renders (a prerender in its memo): a signal it writes needs `{ ownedWrite: true }` (`REACTIVE_WRITE_IN_OWNED_SCOPE` otherwise).
- A component outside the chart host (`ChartLegend`) does not inherit the `chart()` class's tokens: it takes `chart()` itself. The `--gc-*` aliases of the host's shadcn tokens
  are set from Glaze's tokens in `chart()`; chart.css's fallbacks follow `.dark`, which Glaze's themes never set.
- `onCleanup` runs during SSR `disposeOwner` in Solid 2: guard browser-only cleanups like `cancelAnimationFrame` (`if (frame !== 0 && typeof cancelAnimationFrame === 'function')`).
- Charts with dense SVG text (`sankey`, `sunburst`, `radar`) need `WebkitFontSmoothing: 'antialiased'` and `textRendering: 'optimizeLegibility'` on the reference wrapper to match Glaze's `reset.css`.
- Untraced oracle `click` steps run through Playwright's async `page.click` (needed for SVG targets like sunburst), while traced `click` steps run in-page on frame 0 of the frame clock (`el.focus?.(); el.click()`) so click-triggered transitions start on the same frame on both sides.
- Passing a prop object whose callback closes over a signal (e.g. `feature={{ getFeatureColor: (f) => map()[...] }}`) does not invalidate a memoized chart `definition` when the signal changes; read the signal in the prop expression outside the callback.
- Calling a render function directly inside `<Show>`'s callback (`{(m) => props.content(m())}`) runs once in a non-tracking owner scope and freezes on the first value; render it inside a reactive JSX child (`<Show ...>{props.content?.(m())}</Show>`) so updates re-evaluate.
- Returning two separate `<div ref={host}>` branches (`if (!ready) return <div/>; return <div/>`) mounts two different DOM elements in Solid (unlike React reconciliation), losing `onSettled` listeners on `host`; keep one outer `<div ref={...}>` with `<Show>` inside.
- A chart with an inert `<Chart>` before the interactive one (`LiveYLabels` before `<Chart>` in `LiveLineChart`) matches the inert surface on `[data-bkm-chart] .ts-chart-surface` / `svg.ts-chart`; point hover/keyboard oracle cases at `host: '[data-bkm-chart="..."] > .ts-chart-host'`, keep a root-host case for the outer contract, and wait past stepped label animations (`tail: 1500` > `LABEL_POOL * COMMIT_MS`) before `settle`.
- React `onKeyDownCapture` and `onBlur` (which binds bubbling `focusout`) on a chart host do not translate to JSX props in Solid 2: attach `keydown` (capture) and `focusout` via `addEventListener` inside `onSettled`.
- `<Chart renderTooltipBody>` must return a Solid component that reads `context.primaryPoint` / `context.points` inside JSX rather than reading them at the top of `renderTooltipBody`, or every hover move tears down and remounts the tooltip panel.
- TanStack Charts 1.5 cleans up finished WAAPI tooltip enter animations that 1.1 kept (`fill: both`). Heatmap's outer tooltip overrides transform and translate; for the animated variant its changing property is opacity, and its scale spring belongs to the inner body. Keep that outer layer stable with `will-change: opacity` (the instant variant keeps its positioning layer with `will-change: transform`): a transform layer can give updated text runs a different raster origin from unchanged text when the box moves. Identical computed styles and text ranges do not prove identical glyph caches; replacing unchanged Text nodes isolated that browser raster difference without changing geometry.
- The pinned React showcase applies the same opacity hint to animated heatmap tooltips in
  `showcase/migrated/charts/styles.css`. The [reference patch](../../verification/charts/oracle/showcase/heatmap-tooltip-compositing.patch)
  is applied and checked against the pin at showcase sync. Matching the compositing layer
  stabilizes the glyph raster origin in sweep and keyboard screenshots while preserving
  tooltip geometry, timing and interactions.
- Seeded two-pass entrances (Bar squares/depth `entered`, Scatter `revealed`, Composed `growing.current` clear): flip the post-seed signal or clear the transient ref in a `queueMicrotask` so `<Chart>`'s `onSettled`/`createEffect` mounts or updates the seeded scene in the current flush first.
- Carrier side-effect registration (`registerDepth` in `bar/depth-carriers.ts`): data-props charts never import carrier modules, so the shell must register optional feature builders directly.
- Solid 2 `createMemo(fn, { equals })` takes two arguments (no Solid 1 `initialValue` middle argument).
- Oracle probes for native bars: TanStack encodes keys as `bars:string:<idx>:<series>` (and rounded stacked bars render `<path>`, not `<rect>`), so match `[data-ts-key^="bars:"][data-ts-key$=":0:<series>"]:not(g)`.
- Gauge cases opt into `startupClock: 'frozen'`: the oracle freezes startup at logical time zero from its init script through SSR paint and hydration,
  then releases after the host and fonts are ready. `performance.now`, rAF, `document.timeline.currentTime`
  and `Animation.startTime` share the same native-to-logical mapping; explicitly assigned animation origins
  and paused animations are preserved. Gauge caches `startTime - clocks.frame` at mount and reuses it for
  late-added ticks: quantizing only JS time left the SSR CSS origin 50–66.67 ms earlier in the first experiment
  (one earlier loaded run measured 450 ms). The startup freeze makes that compensation zero on both sides,
  so `gauge-arc` retains its complete late-tick per-frame comparison and settled frames; no timing-offset
  exemption is needed. This is opt-in because unrelated cases such as Sunburst and Funnel have real
  `setTimeout` startup phases; freezing only their animation clocks would let those phases finish at logical
  time zero. They retain the regular sampler. The native-clock regression is `scripts/chart-oracle/startup-clock.test.mjs`.
- Oracle Chromium launches with `--disable-threaded-animation` (alongside `--disable-gpu`) so CSS transitions and WAAPI animations resolve `startTime` synchronously on the main thread at commit, and the sampler's trace frame clock shifts active document-timeline animations' `startTime` across dropped frames so CSS/WAAPI stay locked to the same 1/60 s grid as JS motion.
- The package ships TS source: consumers typecheck it directly under isolated `node_modules` and `target: "ES2022"`. Runtime packages and `@types/*` imported by shipped `src/` (such as `d3-shape`, `@types/d3-*`, `@types/geojson`) must be in `dependencies`, not `devDependencies`, and shipped code must avoid ES2023+ array methods (`toSorted`, `toReversed`, `findLast`).
- Oracle fixtures run the reference's defaults. Turning a default off (`showInTooltip: false`, `showDots: false`) to get a case green hides exactly the motion it would have compared; the guides port hid a dot-order bug that way. Every feature a port adds needs a mutation proof: break it and some case fails in both themes. Light-theme diffs under the pixel threshold are covered by probes or host attributes, never by tolerance.
- A reference with a defect is patched by a committed, applied-at-sync diff (verified against the pinned commit and failing loudly if it does not apply cleanly), never by accepted divergences.
- Pin reference clones per worktree and verify `HEAD`, working-tree status, byte-equal `git diff` against the committed patch, and unpatched file blobs before every oracle run.
- The host contract compares **attribute names**, not values. Case-owned fingerprints must encode
  their digest in the attribute name (for example `data-oracle-geometry-<digest>`), removing the
  previous digest when it changes. A value-only fingerprint silently proves nothing. Normalize
  equivalent browser colour serializations to actual sRGB paint bytes before hashing; `light-dark()`
  can serialize a direct OKLCH colour as Lab. Keep these contracts in the family's fixture, not in
  the shared comparator, and prove them with mutations in both themes.
- Concurrent radial entrances need one sampled clock: when the generic sampler pauses the SVG
  curtain, its case-owned fixture pauses bin fades at that same time. Preserve the original
  durations, delays and keyframes and fingerprint them; synchronizing clocks must not disable
  the reference's default entrance.
- Prove entrance oracle cases with a mutation (temporarily delete the entrance animation and confirm the case fails): settling before shooting hides missing reveals, so pause the replayed WAAPI animation to check timing/keyframes and shoot mid-animation fractions.
- Do not bind SVG attributes driven imperatively by `motion-dom` springs (`transform`, `cy`) reactively in JSX; keep static initial values (computed once from initial props so SSR and first paint preserve controlled coordinates) and let the motion host own updates exclusively.
- When a native SVG plot rebuilds its drawing layers, let the host effect observe the same rendered artwork as the SVG child. Rebind its DOM handles after the artwork commits, including when only layer configuration or scoped paint IDs changed.
- Mount a DOM host that measures width synchronously on mount inside `onSettled` (not inside the `createEffect` that tracks that width), or Solid 2 dev diagnostics flags `EFFECT_WRITES_OWN_SOURCE`.

# The component API

Each carrier child becomes a data prop of the same props type, in `cartesianTable` order:
single carrier `prop?: Props | boolean` (`true` = no props), repeated carrier an array. A
family's own series go in its own array prop (`areas`, `lines`, `bars`). Paint order between roles
is the table order; when bklit lets the author place a layer below or above the series (reference
areas), the prop carries `layer: 'below' | 'above'` and the table lists it accordingly. Drop props
the migration kept only for bklit-ui compatibility (documented "has no effect").

# A family's oracle cases

1. A fixture in `verification/charts/oracle/fixtures/<family>.ts` with fixed dates (never
   `Date.now()`), values from the showcase demo (`showcase/lib/docs-data.ts`,
   `components/demos/<route>.tsx`).
2. `verification/charts/oracle/reference/<case>.tsx`: the migrated JSX API, an `.oracle-box`
   wrapper and an `#oracle-update` button when the case updates data.
3. `stories/oracle/<name>-chart.stories.tsx`: title `Oracle/<Name>Chart`, the same frame through
   Glaze props.
4. `verification/charts/oracle/cases/<family>.ts`: probes (reference class names; Glaze's are the
   `gc-` renames), steps covering entrance, hover, a slow scrub and a fast sweep (each traced, the
   scrub with a `tail` so the sweep starts settled), leave, data update, keyboard (`focus` then
   `key` steps) and every interaction the demo page shows.

The oracle rejects traces whose reference probes stay still. It samples the pose
before input as well as after dispatch, so immediate movement of the Heatmap
tooltip is visible in the trace. Select the marks that move and include enough
frames to reach delayed entrances, such as newly added Gauge notches. When the
reference keeps the measured marks still, give the step a `staticReason`. The
comparison still runs for those steps. A Ring focus outline or a Choropleth
fill change can leave the measured geometry and opacity unchanged.

Cover each state the showcase demo has (loading, empty, variants on its controls) with a case.

What the harness cannot see, and how a case gets around it (all in the case's own files, never the harness):

- A looping CSS animation (the loading pulse and sweep) never settles and a bbox ignores `clip-path` / `mask`: the page sets `data-freeze` (a / b / c) on `.oracle-box`
  (`frame.css` pauses every animation under it at a fixed offset) and the case shoots the frozen frames. After a status flip the page freezes itself when the host shows the loading look.
- Phases that advance on `setTimeout` (loading -> ready) land on a frame that depends on machine load, and a pulse exit starts from wall-clock events: do not trace across them
  (the reference against itself differs). Shoot the settled states on both sides of the transition.
- A press-drag (segment, brush) is a page button calling `fixtures/synthetic-drag.ts`, which fires the pointer / mouse events on animation frames. Only one drag per page works on the reference.
- The reference reads `--bkm-foreground` / `--radius` from the showcase; `frame.css` gives them Glaze's values (as `showcase.mjs` face.css does for the tooltip surface).
- `leave` traces need a probe that is always visible (a series), or the "never visible" check fails when every hover part has faded.
