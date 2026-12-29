---
type: Reference
title: 'Upstream issue draft: Sparkline view overwrites spring-animated guide transform and dot cy'
status: draft
description: >
  Draft issue for Poggen/fluid-effect-ui documenting the DOM-ownership conflict between
  `effect-ui/charts/sparkline.ts` and `effect-ui/charts/sparkline-host.ts` at commit `faa9e205`.
when: Before filing or revisiting the reference patch in `verification/charts/oracle/effect-reference/patches/sparkline-dom-ownership.patch`.
timestamp: 2026-12-01
---

# Upstream issue draft (`Poggen/fluid-effect-ui`)

- **Target repository**: `Poggen/fluid-effect-ui`
- **Pinned commit**: `faa9e205d13b313af0e99c2f727b5936ece1ed00`
- **Status**: Draft only (not filed; owner decides).

---

## Title

`Sparkline: declarative transform/cy attrs in sparkline.ts clobber sparkline-host.ts motion-dom springs`

## Summary

`effect-ui/charts/sparkline.ts` declaratively writes `transform="translate(${hovered?.x ?? 0} 0)"` on `[data-sparkline-guide]` (line 184) and `cy="${active ? hovered.y : 0}"` on `[data-sparkline-dot]` (line 209) on every hover index change, while `effect-ui/charts/sparkline-host.ts` imperatively animates those exact two attributes via `motion-dom` springs (`motionX.on('change', ...)` and `motionY.on('change', ...)`).

When `motion-dom`'s frame loop wakes from idle (after a resting or settled hover), the asynchronous DOM patch from `view` lands after `motion-dom`'s rAF callback on every index crossing, snapping the crosshair and indicator dot to the raw target coordinates for 1–2 frames before teleporting back onto the spring curve.

## Reproduction

1. Render any interactive `Sparkline` (`kind: 'area' | 'line' | 'bar'`, default `hoverTransition: true`, `springConfig: { stiffness: 300, damping: 30 }`) at `800px` width with 24 points.
2. Hover the chart and wait for the guide to settle (spring loop idle).
3. Perform any of:
   - A fast pointer sweep across the chart (`0.2 -> 0.85` over 200 ms),
   - A slow scrub across the chart (`0.1 -> 0.9` over 900 ms), or
   - Keyboard focus, `ArrowRight`, settle, then `End` (or `ArrowLeft`, then `Home`).
4. Sample `[data-sparkline-guide]` and `[data-sparkline-dot]` bounding boxes on every animation frame.

## Trace evidence (60 Hz frame-quantized clock)

1. **Fast sweep (`from 0.2 to 0.85`, 200 ms, `[data-sparkline-guide]` `x`)**:
   - Frames 2–13 jump to raw pointer targets on every frame (`207.1 -> 241.5 -> 276.0 -> 344.8 -> ... -> 689.2`), completely masking the spring.
   - On frame 14 (once the pointer stops moving), the guide teleports **backwards 280.5 px** from `689.2` to `408.7`, then springs forward (`408.7 -> 448.1 -> 485.7 -> 523.4 -> 557.3 -> 584.9`).
2. **Keyboard `End` after settling at index 1 (`[data-sparkline-guide]` `x`)**:
   - Frame 0: `34.9`
   - Frames 1–2: jumps to target `792.5` for two frames.
   - Frame 3: teleports **backwards 729.9 px** to `62.6`, then springs forward (`62.6 -> 124.0 -> 207.6 -> 297.3 -> ... -> 792.5`).
3. **Slow scrub (`0.1 -> 0.9`, 900 ms, `[data-sparkline-guide]` `x`)**:
   - Single-frame forward teleport spikes of 100–297 px on every index crossing (frames 2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 31, 34), snapping back to the spring curve on the following frame.
4. **Keyboard `Home` on a line sparkline (`[data-sparkline-dot]` `y`)**:
   - Frame 1 flashes `cy` to target `17.1`, then snaps back to `7.2` on frame 2 and springs cleanly (`7.2 -> 8.0 -> 9.2 -> 10.4 -> ...`).

## Proposed fix

Compute the initial guide/dot coordinates once in `init` (preserving real first-paint coordinates for a non-null controlled `hoverIndex`) and pass those static coordinates to `sparklineSvg`, letting `sparkline-host.ts` exclusively own `transform` on `[data-sparkline-guide]` and `cy` on `[data-sparkline-dot]` on all subsequent updates (`motionX.jump` / `motionY.jump` already positions them synchronously on first hover, `hoverTransition: false`, and `prefers-reduced-motion: reduce`):

```diff
--- a/effect-ui/charts/sparkline.ts
+++ b/effect-ui/charts/sparkline.ts
@@ -60,6 +60,8 @@ function sparklineSvg(
   layout: SparklineLayout,
   width: number,
   hover: number | null,
+  initialX: number,
+  initialY: number,
 ) {
   const height = sparklineHeight(props)
   const padding = sparklinePadding(props)
@@ -181,7 +183,7 @@ function sparklineSvg(
       ),
       h.g
         .attr('data-sparkline-guide', '')
-        .attrs({ 'aria-hidden': 'true', transform: `translate(${hovered?.x ?? 0} 0)` })
+        .attrs({ 'aria-hidden': 'true', transform: `translate(${initialX} 0)` })
         .class('pointer-events-none', active ? '' : 'hidden')
         .children(
           variant === false
@@ -206,7 +208,7 @@ function sparklineSvg(
           props.dot !== false &&
             h.circle.attrs({
               'data-sparkline-dot': '',
-              cy: String(active ? hovered.y : 0),
+              cy: String(initialY),
               r: '3.5',
               fill: color,
               stroke: 'var(--chart-background)',
@@ -219,12 +221,28 @@ function sparklineSvg(
 export const Sparkline = Html.component({
   name: 'Bklit.Sparkline',
   props: SparklineProps,
-  model: Schema.Struct({ width: Schema.Finite, index: HoverIndex }),
+  model: Schema.Struct({
+    width: Schema.Finite,
+    index: HoverIndex,
+    initialX: Schema.Finite,
+    initialY: Schema.Finite,
+  }),
   message: Message,
   events: SparklineEvents,
   restore: false,
 }).make({
-  init: () => ({ width: sparklineWidth, index: null }),
+  init: ($) => {
+    const hover = $.props.hoverIndex ?? null
+    const point =
+      hover === null
+        ? undefined
+        : sparklineLayout($.props, $.props.width ?? sparklineWidth).points[hover]
+    const valid = point !== undefined && Number.isFinite(point.y)
+    return {
+      width: sparklineWidth,
+      index: null,
+      initialX: valid ? point.x : 0,
+      initialY: valid ? point.y : 0,
+    }
+  },
   update: {
     Measured: ($, { width }) => (width === $.model.width ? $.model : $.evolve({ width })),
     HoverObserved: ($, { index }) =>
@@ -245,6 +263,6 @@ function sparklineSvg(
         width: props.width === undefined ? '' : `${width}px`,
       })
       .onMount(MountSparkline({ configuration: props, width, hover }))
-      .children(sparklineSvg(h, props, layout, width, hover))
+      .children(sparklineSvg(h, props, layout, width, hover, model.initialX, model.initialY))
   },
 })
```

See also the committed oracle patch at [sparkline-dom-ownership.patch](../../../verification/charts/oracle/effect-reference/patches/sparkline-dom-ownership.patch).
