---
type: Reference
title: Fluid port: popover
status: active
description: >
  The primitive Popover, built from the FF color picker's popup.
when: >
  Changing solid/popover, the fluid popup motion, or reviewing the popover story.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T18:00:00+08:00 }
---

FF has no general popover. `popover` is Ark Popover with the panel of FF's
`ColorPickerPopover` (registry/default/color-picker.tsx), the nearest FF part:

- **Surface.** Two levels above the substrate with the level-3 shadow (`surfaceStyles(level, 3)`),
  `shape.container` radius and the 12px (p-3) inset; the portal states its own font and ink. A
  menu inside lands one level higher (`surfaceScopeTheme`).
- **Motion.** `attachFluidPopup` on the `moderate` tier with `origin: 'side'`: origin and 4px slide
  follow the resolved `data-side`, FF's `popupMotionClass` (the color picker keeps its fixed
  `top left`).
- **Positioning.** `bottom`, 6px gutter, `fixed` strategy and the 2D-translate positioner of the
  menu; Ark's `positioning` overrides.
- **Naming.** Ark checks for a title and description once, a frame after the root mounts; the panel
  stays mounted (hidden while closed) and names itself from the parts it holds on each open.
- **Marker.** The panel's own marker is `data-fluid-popover-content`: Ark's part attribute is
  `data-popover-content="<id>"`, and overwriting it hides the content from Ark (no focus, no
  dismissal).
- Ark names `PopoverCloseTrigger` "close"; a visible label needs its own `aria-label`.
- The beUI goo and morph popovers stay in `patterns/effects/`.
