---
type: Reference
title: Fluid port: tooltip anchoring
status: active
description: >
  AnchoredTooltip merged into the FF Tooltip as positioning options.
when: >
  Changing solid/tooltip's anchorRef, anchorPoint, followCursor or rich options.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T18:00:00+08:00 }
---

`AnchoredTooltip` is deleted; `tooltip` keeps FF's label, delay group and choreography and adds:

- `anchorRef` (element or getter): Ark positions against it (`getAnchorElement`; an SVG element as a
  virtual element). No trigger is rendered, so the consumer controls `open`; the anchor gets
  `aria-describedby` while open. Ark's Escape tracking stops the key at the document, which would
  swallow an anchor's own Escape (a data cell, say): with an anchor, the tooltip listens after it instead
  (`closeOnEscape` off).
- `anchorPoint`: fractions of the anchor's box; repositions when it changes.
- `followCursor: true`: the tooltip sits at the pointer (a zero-size anchor rect, `reposition()` on
  each move) and is not interactive; the keyboard falls back to the anchor (point). FF's
  `'x' | 'y'` axis follow is unchanged.
- `rich`: the content sits on the dropdown's popup surface (`layer.popover`, shadow 3, menu
  container radius, foreground ink) instead of the inverted label, so muted text keeps its
  contrast. A Glaze addition; the attachment preview and the bar demo use it.
- `id`, `open`, `triggerClass` for the consumers that owned them before.
