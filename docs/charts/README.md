---
type: Index
title: Glaze charts
description: >
  Where Glaze's charts live, how a chart change is checked, and where the porting oracle fits:
  a tool for porting from the bklit reference, not a test every chart change runs.
when: >
  Before changing or reviewing anything under src/charts, src/motion/chart, src/components/*-chart.tsx,
  src/chart.css or stories/charts.
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-07T13:00:00+08:00 }
---

# Glaze charts

The 16 chart families were ported from `bklit-tanstack-charts` and are now Glaze's own. The layers
(engine, seam, kit, motion, style, components, stories) and the public surface are in
[port-plan#layers](port-plan.md#layers).

# Checking a chart change

A change to a chart, including an upgrade that deliberately departs from the bklit reference, is
judged like any other component:

- its stories, looked at with `bun run sb:shot <story>` ([stories/AGENTS.md](../../stories/AGENTS.md));
- the chart e2e specs (`tests/storybook/{chart-guides,chart-regressions,radial-chart,sparkline-chart,stat-and-profit}.spec.ts`, or `bun run test:affected`) and SSR tests;
- `bunx vp run check`.

`motion/chart` stays framework-neutral; Solid code follows the Solid 2 guide.

# The porting oracle

`bun run chart:oracle` compares a Glaze chart with the React reference frame by frame. It is the
acceptance gate for **porting** a family from bklit (or explicitly re-checking parity), and nothing
else: a chart change that is not a port does not run it, and a family that has moved away from
the reference is expected to fail it. Its parts stay in the repo for the next port:

| Part                             | Location                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Runner, sharding, comparator     | `scripts/chart-oracle/` (`bun run chart:oracle`, `chart:oracle:shard`, `chart:oracle:doctor`, tool tests `bun run test:chart-oracle`) |
| Cases, reference pages, fixtures | `verification/charts/oracle/`                                                                                                         |
| Glaze side                       | `stories/oracle/` (served by the dev Storybook only; the static build omits it)                                                       |
| Rules for a port                 | [solid-translation](solid-translation.md), [port-plan](port-plan.md)                                                                  |

The chart stories and tests import their sample data from `verification/charts/oracle/fixtures/`:
the reference pages share those files (the showcase sync copies them), so the data stays there.
