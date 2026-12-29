---
type: Proposal
title: Effect UI radial controlled selection can retain a stale cursor and suppress input
status: draft
description: Minimal radial-host correction at faa9e205, applied and byte-verified by the chart oracle.
---

# Reproduction

With four bins, `nowIndex=3` and `hoveredIndex=1`, the SVG scrubber starts at 360 degrees.
The spring already holds the selected angle (135 degrees), so its change subscription never
paints that initial position. Next, externally select index 0 and press ArrowRight: the input
cache still contains index 1 and suppresses the callback, leaving the selection at 0.

# Correction

At mount, paint the initial frame. Each update synchronizes the input deduplication cache to
the accepted controlled index and writes the current spring angle even when it did not emit
change. Animated updates still retain their spring trajectory.

The exact patch against `Poggen/fluid-effect-ui@faa9e205d13b313af0e99c2f727b5936ece1ed00`
is [radial-controlled-selection.patch](../../../verification/charts/oracle/effect-reference/patches/radial-controlled-selection.patch).
It changes only `effect-ui/charts/radial-host.ts`; the oracle verifies the ordered full patch
set and whole-tree bytes on every run. No upstream issue has been sent.
