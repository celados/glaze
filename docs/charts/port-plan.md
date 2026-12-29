---
type: Playbook
title: Porting bklit charts to Glaze
status: closed
description: >
  Completed plan and work order for rebuilding bklit's charts (as shown on fluid-effect-ui) in Glaze,
  by dissecting the MIT bklit-tanstack-charts migration into Glaze's layers and translating its React
  shell to Solid 2. Acceptance is a machine oracle against the reference rendering, not a person's eye.
when: >
  Historical record of the bklit chart port; before changing the chart layers, public chart kit or oracle.
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-30T18:30:00+08:00 }
---

# Goal

Glaze ships charts that look and feel the same as bklit's (fluid-effect-ui.vercel.app/charts):
same marks, motion timing, hover damping, tooltip, date pill, loading and entrance. Each chart is a
composition of Glaze layers; there is one `<Chart />` host and no JSX children API.

The hand-written charts of the spike (`fdd729c6`, `63e80f61`) are replaced, not polished. The
failed polish attempt is kept only as `.scratch/discarded-polish.patch`.

# Source

- `bklit-tanstack-charts` (MIT), `showcase/migrated/charts/` at `9bdabac`: bklit rebuilt on
  `defineChart`, verified side by side against bklit in Chrome. This is what we port. Local clone:
  `<glaze>/.scratch/bklit-tanstack-charts-migration/`.
- `bklit-ui` at `f7b3bd2` (MIT): the original, cloned by the showcase into `showcase/repos/`. Read
  it when the migration's comment cites a bklit `file:line` and the behaviour is unclear.
- `docs/UPSTREAM-GAPS.md` of the migration: every custom piece of code cites the gap that forced it.
  The migration is on TanStack Charts 1.1; Glaze is on 1.5. When a gap is closed in 1.5, the native
  path replaces the custom code (check the 1.5 changelog and types before porting a gap module).

Size: 322 files, 41.6k lines. About 18.7k lines are pure TypeScript (moved, not rewritten);
21.2k lines in 153 files import React (translated). The React surface is concentrated in the
shells, the config-carrier children, contexts, hover-host, loading phase and legends.

# Acceptance: the oracle

Nobody reviews charts by eye for parity. `bun run chart:oracle <case>` decides.

The reference is the migration's own React rendering (same renderer, same DOM, so a near-exact
comparison is possible); bklit itself is a secondary reference only when the migration documents a
divergence.

- **Cases** live in `verification/charts/oracle/cases/<chart>.ts`: data fixture, size, theme, and a
  scenario. The reference side of each case is a React file in
  `verification/charts/oracle/reference/<chart>.tsx` (the migrated JSX API); the Glaze side is a
  story `Oracle/<Chart>` with the same data through Glaze props. Both read the same fixture.
- **Harness**: `scripts/chart-oracle/` syncs the reference files into the showcase clone as an
  `/oracle-<worktree>/<case>` route (bare page, fixed box, the same Inter file, fixed background),
  ensures the showcase (pinned commits, `pnpm dev` on :5200, shared by every worktree) and Storybook
  (`sb:ensure`), then runs the scenario in both, light and dark, on a frame-quantized clock with
  synthetic pointer, key and focus events (`:hover` forced through CDP).
- **Checks** per scenario step:
  1. _Settled frames_: chart box screenshot after entrance, after each hover target settles, after
     a data update settles. Pixel diff with a small anti-aliasing tolerance.
  2. _Motion traces_: during scripted pointer paths (slow scrub, fast sweep, enter/leave, keyboard
     steps) the positions and opacities of the hover parts (crosshair, dots, date pill, tooltip
     panel, highlight band) are sampled every animation frame on both sides; the curves are
     compared after time alignment. This is what "手感" means in a test.
  3. _Host contract_: the host attributes and CSS variables the CSS keys on.
- A case passes when all three are within tolerance. A chart is done when every case passes.
  Accepted divergences are listed per case with the reason; there are none by default.

This is a deliberate exception to "Fluid Functionalism is not a verification target": for charts
the target is exact parity with a reference that exists and runs locally.

# Layers

The migration already separates most concerns; the port makes the separation Glaze's layers and
removes React from all but the bindings.

| Layer      | Glaze location                                 | Holds                                                                                                                                                                                                                                                                                                                                       |
| ---------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Engine     | `@tanstack/charts` (optional peer)             | `defineChart`, marks, scales, focus, tooltip, `motion()`                                                                                                                                                                                                                                                                                    |
| Seam, host | `src/primitives/chart.tsx`                     | TanStack re-exports and the Solid `<Chart />` host                                                                                                                                                                                                                                                                                          |
| Chart kit  | `src/charts/`                                  | The migration's `kit/` and family folders: pure builders (`scales`, `format`, `cartesian/{series,axes,grid,overlays,definition,...}`, each family's `definition.ts`), the role table (`table.ts`), and the Solid shells (`cartesian/cartesian-chart.tsx`, `time-series-chart.tsx`, loading phase, keyboard hold, touch focus, drag select). |
| Motion     | `src/motion/chart/`                            | Framework-neutral DOM attachments and motion values: springs, spring curve/animate, band spring, marker springs, easing, hover overlay, host writes, tooltip box motion and placement, entrance origin. Never imports Solid.                                                                                                                |
| Style      | `src/chart.css` + `src/styles/chart.stylex.ts` | `styles.css` with `bkm` renamed `gc` (`data-gc-*`, `--gc-*`, `.gc-*`); `chart()` sets bklit's `--chart-*` values, the tooltip surface from Glaze's tokens.                                                                                                                                                                                  |
| Components | `src/components/<name>-chart.tsx`              | The public chart: data props -> role table (`cartesianTable`) -> shell. Strictly data-props-only (no `children`, no `overlay`). A few lines each.                                                                                                                                                                                           |
| Stories    | `stories/charts/<name>-chart.stories.tsx`      | Browsing stories (`Charts/<Name> Chart`) covering every component variant and one `overlay` composition per family.                                                                                                                                                                                                                         |

Public surface (settled in Phase 3): all 16 chart components (`src/components/*-chart.tsx`) and companion components (`area-chart-loading`, `line-chart-loading`, `bar-chart-loading`, `chart-legend`, `chart-brush-layout`, `projection-path`), `@celados/glaze/stylex/chart`, `@celados/glaze/chart.css`, `@celados/glaze/primitives/chart`, and the chart composition kit (`@celados/glaze/charts/kit` with explicit named exports plus one `@celados/glaze/charts/<family>` entry per family uniformly exporting `<Family>Shell`, `<Family>ShellProps`, `<Family>ChartProps`, `<Family>ChartState` and, for carrier-based families, `<family>Table`; `charts/cartesian` exports `CartesianShell` and `TimeSeriesShell`). Everything else under `src/charts/` and all of `src/motion/chart/` stays internal (enforced by `scripts/verify-package-boundary.mjs` and `scripts/lint-component-imports.mjs`), and the temporary `.fallowrc.jsonc` ignores have been removed with dead code deleted. Their DOM is TanStack's and the kit's, not a UI SDK component's: the DOM contract lint skips them (`scripts/dom-contract.mjs`), the oracle holds it; the chart springs are a second spring source (`scripts/lint-spring-source.mjs`).

## API: data props instead of carriers

The migration's children are config carriers: they render nothing; the shell reads their props into
a role -> props table (`read-children.ts`) and the builders read the table. Glaze keeps the table
and drops the children: each carrier becomes a prop of the same props type.

```tsx
<AreaChart
	data={rows}
	areas={[
		{
			dataKey: 'revenue',
			fill: 'var(--chart-line-primary)',
			fillOpacity: 0.3,
			fadeEdges: true,
		},
	]}
	grid={{ horizontal: true }}
	xAxis
	tooltip
/>
```

- A single carrier (`Grid`, `XAxis`, `ChartTooltip`) is `prop?: Props | boolean`.
- A repeated carrier (`Area`, `Line`, `ReferenceArea`, `ChartMarkers`) is an array prop.
- Custom content follows Glaze's ownership rule: styled components (`src/components/*-chart.tsx`) take data props only. Custom overlays that read bklit's chart context (`useChart()`, `useSankey()`, `useSunburst*()`, `useChoropleth*()`, heatmap/bar/polar state) compose the public family shell (`@celados/glaze/charts/<family>`) via `overlay?: (chart: <Family>ChartState) => JSX.Element`, where `<Family>ChartState` is an object of Solid accessors and imperative focus/zoom actions, paired with `PlotOverlay` (`@celados/glaze/charts/kit`) for plot-space SVG marks.
- `read-children.ts`, `carrier-registry.tsx`, `stable-children.tsx`, `role.ts`, `children.ts` are
  not ported.

# React -> Solid 2 translation rules

Settled on Area and Line: [solid-translation](solid-translation.md), with the port tools. The
short version:

- A component body runs once. `useRef` is a `let`; `useMemo` is `createMemo` when it depends on
  props, a plain value otherwise; `useCallback` disappears.
- `useEffect`/`useLayoutEffect` with cleanup: Solid 2 effect split (compute, apply) or `onSettled`
  for mount work; the migration's "assigned every render" ref trampolines become direct reads of
  props inside the callback.
- `useSyncExternalStore` stores become signals.
- `key={revealSignature}` remounts become a keyed `<Show>`/`<Switch>` on the signature.
- Context used only to pass values down inside the shell becomes arguments.
- The DOM attachments in `src/motion/chart/` never import Solid.

# Phases

| Phase               | Owner                                   | Output                                                                                                                                                                           | Gate                                                                             |
| ------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 0 Oracle (done)     | Opus                                    | harness, Area cases (static, scrub, sweep, update, loading, dark)                                                                                                                | reference vs reference run is clean; current spike fails visibly                 |
| 1 Foundation (done) | Opus                                    | kit + motion + style layers for cartesian; `<AreaChart>`, `<LineChart>`; translation rules doc; a filled-in dispatch brief                                                       | Area and Line pass every case                                                    |
| 2 Families (done)   | Sonnet, one task per batch, in parallel | all 16 chart components across 15 families, 118 oracle cases                                                                                                                     | every case of every batch passes; Opus reviewed each batch once                  |
| 3 Close (done)      | Opus                                    | `overlay` on all 15 shells, public `@celados/glaze/charts/*` kit, fallow entries removed & dead code deleted, browsing stories (`Charts/*`), skill catalog, docs, decision entry | `bun run lint`, typecheck, SSR, hydration, build, 2× full oracle (118/118) green |

Phase 2 batches (each brings its cases and reference files):

1. Cartesian utilities on Area/Line: brush, segment, markers, reference area, projection, pattern
   area, legend, loading variants (`*-loading`).
2. Bar family: bar, bar depth, bar squares; composed.
3. Polar: pie, ring, radar, gauge.
4. Scatter, candlestick.
5. Heatmap, funnel.
6. Sankey, sunburst, choropleth.
7. Live line.

A dispatched batch gets one brief: the template chart to copy (Area), the translation rules, the
layer table, the oracle command, and "done = oracle green; report blockers, do not loosen
tolerances or add accepted divergences without asking".
