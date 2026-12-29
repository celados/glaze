---
type: Reference
title: 'Upstream issue draft: ProfitLossLine focus sign never reaches its hover CSS'
status: draft
description: >
  Evidence and committed source patch for the missing profit/loss focus attribute
  in the pinned Effect UI reference, plus the separate tooltip fixture correction.
when: Before revisiting the profit-loss-focus-sign reference patch.
timestamp: 2026-12-02
---

# Missing focus-sign writer

Target: `Poggen/fluid-effect-ui` at `faa9e205d13b313af0e99c2f727b5936ece1ed00`.
This is an issue draft, not a filed issue.

A mixed-sign profit/loss chart's focused sign should remain opaque while the other sign fades
to 0.25. The pinned source already declares this behavior:

- `effect-ui/chart-core/cartesian/definition.ts` builds `hover.plSigns` for its visible rows.
- `effect-ui/chart-core/cartesian/hover-css.ts` emits rules selecting `data-bkm-plf`, with
  `--bkm-series-stop-opacity:.25` for the opposite sign. The explicit legend attribute
  `data-bkm-pl` takes precedence.
- `effect-ui/chart-core/cartesian/time-series-paint.ts` updates the focus attributes, but never
  writes or clears `data-bkm-plf`. No other TypeScript source writes it either.

The `profit-loss-line` oracle's newly added settled hover screenshot exposed the missing
connection: reference stops remain 1/1 while Glaze stops are 0.25/1. Before the correction,
light failed with 0.30% differing pixels and dark with 0.25%; the screenshot also included the
independent tooltip fixture mismatch below. Glaze's `hover-host.ts` already supplies the sign,
and its Storybook test asserts 0.25/1. Changing that behavior would hide the reference defect.

# Committed correction

`verification/charts/oracle/effect-reference/patches/profit-loss-focus-sign.patch` adds the
writer to `paintTimeSeriesFocus`. It clears the attribute when focus is inactive, the snapshot
is absent, or the focused row has no sign. It maps `activeRow` through `snapshot.rows` before
reading `plSigns`: a full-data focus index is not a visible-row index after zoom or brush.
Ordinary charts skip that lookup when there are no profit/loss rules. Legend precedence and
CSS transition timing remain unchanged.

The pinned `effect-ui/charts/time-series.ts` imports a committed `engine.js` bundle. The patch
also changes that import to `engine-entry`, its pinned TypeScript source entry, so the source
correction is actually executed. No generated engine bundle is edited. Bundling that source
entry for the browser succeeds (625 modules). Subsequent oracle runs must validate visual
behavior; a source build alone is not oracle acceptance.

The oracle now applies an ordered patch list: the prior Sparkline DOM-ownership patch, then
this patch. Pin, exact diff, exact unstaged paths, whole-tree byte verification and the
Sparkline host blob invariant remain enforced. A pristine clone or an exact existing prefix
can advance to the full list. All other working-tree or index changes are rejected without
being discarded. Regression checks cover pristine/full/prefix states, dirty patched bytes,
assume-unchanged dirty bytes, staged changes and an unrelated untracked file.

# Separate tooltip fixture mismatch

The reference fixture supplied `series: []` and an explicit tooltip row labeled `Pnl` without a
color. `time-series-format.ts` resolves that row's color only from the explicit row or regular
series, so its marker was transparent. Glaze's default row uses the data key `pnl` and the
profit/loss series' positive stroke. The reference fixture now explicitly supplies `pnl` and
the same positive color. This is configuration alignment, not a source patch or a tolerance
change.

Local investigation and patch-verifier logs are under the main checkout's
`.scratch/statflow-final-logs/profit-reference-*.log`; final oracle results belong in the final
acceptance report.
