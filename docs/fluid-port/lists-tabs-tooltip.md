---
type: Reference
title: Fluid port: lists, tabs, tooltip
status: active
description: >
  Recorded differences of the checkbox/radio lists, tabs and tooltip ports (Phase 2).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Recorded differences (Phase 2, lists, tabs and tooltip)

Checkbox group, radio group, tabs and tooltip. Pixel results are in
the Phase 2 pull request; the causes of what remains are below.

- **Tailwind `dark:` needs a `.dark` ancestor.** FF's custom variant is
  `&:is(.dark *)`, so the OS color scheme alone never flips `dark:border-*` and
  friends. The reference fixture sets the class from `?theme=dark` (on `<body>`),
  as FF's ThemeProvider does; Glaze's `colors.borderStrong` carries the dark value.
- **Selection layers keep FF's block order.** Two translucent blocks that overlap
  at a split corner blend differently in the other order, so `createSelectionLayer`
  inserts a new block where FF's `blocks` array puts it.
- **Checkbox and radio rows are Ark controls, not role divs.** FF's rows are
  `role="checkbox"|"radio"` divs with the Radix primitive hidden; Glaze rows are
  an Ark label around a native input (the focus target, named by `aria-label`).
  Native checkboxes toggle on Space only (FF also toggles on Enter); native radios
  follow arrow keys themselves, the group adds Home/End. The checkbox square is a
  decorative span: FF already hides its primitive from assistive tech.
- **Tabs: Zag moves focus and selection a frame after the key.** Radix does both
  inside the keydown; Zag's machine uses `raf` (`keydown@1208`, `focusin@1216` in
  the trace). `attachFluidTabs` replays the arrow/Home/End move (and, for `Tabs`,
  the selection and the label state) on the keydown, so pills, ring and labels
  leave on the same frame. A programmatic `focus()` on a tab selects it in Radix
  (automatic activation) but not in Zag; real focus only arrives by Tab (the
  selected tab) or arrows, where both agree.
- **Tabs: the hover pill never crosses the selected tab (FF motion-guidelines, "a selected item takes no part in hover").**
  A hover that starts from nothing or the selected tab, or that jumps to the far side
  of it, fades in on the tab under the pointer (the controller's `isItemBarrier` starts
  a fresh session; FF keys the pill by a run counter); leaving the list is a plain
  fade (FF dropped the slide back into the selected pill, so the item below is now
  moot). The selected fill keeps full opacity while another tab is hovered, and the
  list sits 2px apart (`gap-0.5`). Between rows of any fluid list the lit row holds
  across the 2px seam (FF `seamHold`), and a click there goes to it.
- **Tabs: the hover pill fades in place when the pointer leaves the list.** FF's
  `exit` reads `isMouseInside` for a slide back into the selected pill, but
  AnimatePresence plays the `exit` of the pill's last render, where the flag was
  still true. The slide only happens when the pointer was already outside while the
  pill was up (a keyboard-lit tab). Glaze reproduces what FF renders (`exitTo` is
  captured at the last show), and a fade leaves the travel spring running, as
  Motion does for keys the `exit` does not name.
- **Subtle tabs: the expanding label.** FF measures `offsetWidth` (integer, the
  button centers the label in it, a 0.25px shift) and animates width/opacity/margin
  on `fast`; a label that is leaving keeps the pose of its last render (still
  foreground and bold). While a tab expands the other tabs move under the pills,
  and FF's trajectory then depends on whether the resize callback or the React
  render lands first under the paused clock: the same scene alternated between two
  paths (pill `left` at 16ms steps: `85, 87, 86, 86` against `85, 116, 109, 103`)
  in the reference alone. The `active-label` motion scene therefore compares only
  the frames outside that window (hover, leave, select-16, settled).
- **Tooltip: Zag closes a hoverable label a frame later.** Radix closes inside the
  pointermove; Zag's safe-area tracker acts on the next animation frame
  (`pointermove@1384`, `onOpenChange(false)@1393`). The exit tween matches under an
  8ms shift (ref `1, .789, .429, .156` at 0/16/32/48ms; Glaze `1, 1, .622, .298`),
  so `leave-*` and `reopen-16` carry it. Hover and focus opening, and the exit
  tween itself, are exact.
- **Tooltip: the skip-delay window is rebuilt.** Radix's provider skips the hover
  delay while one is open and for `skipDelayDuration` after; Zag only while another
  is showing. `TooltipProvider` keeps FF's window. Zag opens on focus only for
  `:focus-visible`; Radix on any focus not caused by a pointer press.
- **Tooltip trigger.** FF's `asChild` merges onto the child; Solid cannot, so
  `children` is wrapped in an inline box (focusin/focusout forwarded to the
  machine) or the function-form `render` receives the trigger props.
- **Tabs `value` API only.** `selectedIndex` / `onSelect` on `Tabs` need the child
  order, which Solid does not see; use `value`. A `Tabs` without `value` or
  `defaultValue` selects nothing (FF falls back to the first tab). Since 0.12 the
  FF's TabsSubtle became `Tabs variant="subtle"` and shares the value API (its
  index API and `idPrefix` panels are gone). Since FF f4867a5 upstream's `Tabs`
  is that component and its segmented Tabs is removed: Glaze dropped the
  `segment` variant, `subtle` is the default and a segmented control is
  `SegmentGroup`.
- **Tabs `orientation="vertical"` (Glaze extension, #295).** FF has no vertical
  tabs. Ark's `data-orientation` (root, list, tabs, panels; the engine copies it
  onto its layers) turns the horizontal design a quarter: a column list with the
  panels beside it, the pills and underline bar on the same rects and springs
  (the underline's bar becomes a start border, its hairline the list's start edge),
  pointer tracked along y, keys replayed as Up/Down. `TabsNav` stays horizontal.
- **Glaze additions.** `disabled` on checkbox rows, radio rows and tabs; `portal`
  and `styles` on Tooltip; `styles`/`class` on every root. New tokens:
  `size.{checkSquare,checkRadius,checkMark,radioDot,labelGap}`,
  `colors.borderStrong`, `layer.{indicator,indicatorShadow}` (the selected pill is
  surface level n+3, shadow included).
- **Checkbox group motion: the reference alone is unstable under load.** On main
  (`9021c4f`, Chrome 154, fluid suite flags, clock-animations adapter) all 20 frames of
  `fluid-checkbox-group-motion` are 0 changed pixels, light and dark, in two separate
  runs (each with its own two repeats per side). With three runs in parallel on a loaded
  machine, one run reports `light split-16` and `light split-96` UNSTABLE with the
  whole difference on the reference side (8238 and 1205 changed pixels between its own
  repeats, max channel delta 17-18) while the Glaze side repeats exactly (0 changed).
  The magnitudes match what a post-merge check on a busy machine reported (8253 and
  1203 pixels), so a split frame that differs on a loaded machine is a reference
  property, not a port defect: re-run on an idle machine before reading it. The cause
  inside FF's side was not traced.
- **Glyph stroke cue (resolved).** Sigil 0.5 writes `stroke-width` on the root
  `<svg>`, so the 1.5 → 2 stroke change on hover/selection now shows on the Explorer
  previews' Sigil icons as well. The comparison fixtures use Lucide markup and were
  never affected.
