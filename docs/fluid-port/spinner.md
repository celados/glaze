---
type: Reference
title: Fluid port: spinner
status: active
description: >
  The Spinner primitive: FF Button's loading glyph on its own.
when: >
  Changing solid/spinner or the Button's loading state.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T18:00:00+08:00 }
---

FF draws its loading state inside Button (registry/radix/button.tsx; keyframes `spinner-turn`,
`spinner-breathe` in app/globals.css). `spinner` owns that glyph and
Button renders it, so the two cannot drift. The toast's loading glyph draws it too, with a 1.5
stroke in the 20px banner glyph cell.

- Glyph: two arcs on one eased 1s lap (FF's current glyph, replacing the figure-eight): a group
  rotating 360deg with a circle (r 6.25, stroke 1.5 in a 16 viewBox, `rotate(-90)`) whose dash
  breathes between two dots and two long arcs; reduced motion runs it at 2s. The lap is
  `motion.spinnerDuration`; Progress's indeterminate bar and ring keep the old 2s / 4s rhythm on
  `motion.loopDuration` / `motion.loopBreathDuration`.
- Box: the density theme's control height (FF's h-9 / h-7 spinner box) unless `size` or `styles`
  resize it; the glyph sits at icon size in it (FF draws it at the icon size), or fills the box
  when `size` is given. `strokeWidth` is in the 16-unit box.
- `role="status"` with an accessible name (`label`, default "Loading"); `label={false}` makes it
  decorative, as inside a loading Button, which announces `aria-busy` itself.
- The ad-hoc spinning `IconLoaderCircle` glyphs in blocks and agents are left as they are.
