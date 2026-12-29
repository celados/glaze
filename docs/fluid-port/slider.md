---
type: Reference
title: Fluid port: slider
status: active
description: >
  Glaze additions and recorded differences of the Slider port (Phase 2, A2).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Glaze additions and recorded differences (Phase 2, A2: Slider)

- One `Slider`, two engines picked by the density ladder: the default step renders
  FF's comfortable engine (a bordered row of pips or a scrubber), the compact step
  the thumb engine (ranges, step lists, step dots, value tooltips, click-to-edit
  value). FF switches engines through `SizeProvider` and the DOM; Glaze's density is
  a CSS theme, so the engine is chosen at mount from the computed `size.control`
  (below 32px is compact) and the `size` prop pins it. A theme switched after mount
  does not re-pick the engine, and server markup is the comfortable engine.
- Vertical arrows on a horizontal slider: Zag ignores them, Radix (and the APG)
  steps. Glaze maps ↑/↓ on a thumb to Ark's increment/decrement (Shift: ten steps).
- Range keyboard bounds: Zag stops a thumb at its neighbour (`End` on the minimum
  thumb stops at the maximum thumb's value); Radix lets it pass and swaps. FF's pointer
  path never lets thumbs cross, so pointer frames are unaffected.
- Click-to-edit: FF selects the input text on the next frame and then clears the
  selection with its own controlled value write, so typing appends (a probe typed
  `25` after `60` into `6025`, clamped to 100). Glaze keeps the whole value selected, as
  FF's comment intends, so typing replaces it. The comparison scenes select all on
  both sides before typing.
- Drag moves write the motion value without stopping a press spring in flight
  (framer's `set()` lets a running animation keep writing), which the reference
  trajectories depend on.
- Dark compact fill: FF writes `bg-selected/50 dark:bg-accent/40`, and `dark:` only
  matches an explicit `.dark` class, which the reference fixture sets for `?theme=dark`.
  Glaze's dark theme is that explicit dark, so the fill is the mode-level token
  `colors.selectedFill` (selected/50 light, accent/40 dark, mixed in oklab as Tailwind
  compiles the modifier). The angle slider's fill shares it. It stays neutral under any
  `color` (a selection, not a mark); `highContrast` (Glaze's, FF has none) swaps it for the
  ink, and on the rows makes the handle line ink at rest, since the row's fill sits under the
  label and value.
- Hidden thumb inputs render only when `name` is passed.
- The gliding hover value (FF's `StepHoverValue`): FF mounts a Tooltip per step in a TooltipGroup,
  so the bubble's box springs to the new width and the labels crossfade. Glaze keeps its one
  `aria-hidden` bubble and transitions its `left` on the fast spring (`data-glide`): the label
  and width change at once (with tabular figures, neighbouring steps rarely differ in width). Its
  flip below the track is measured once per hover session (`data-flip`), not by a positioner.
- Track width at mount: FF places the thumbs from the integer `offsetWidth`, then
  springs them to the `ResizeObserver`'s fractional content width (a fraction of a
  pixel). Glaze places them at the first report directly: same resting position,
  without a sub-pixel slide started at a real-time frame. The 2-3 pixel thumb-edge
  differences once recorded here as "raster of a circle at a fractional translate"
  were that slide plus paint history (identical transforms, different intermediate
  paints); with the instant placement and render-check's full repaint before every
  capture those frames are pixel-equal (light) and repeat exactly on both sides.
