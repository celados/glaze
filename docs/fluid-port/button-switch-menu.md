---
type: Reference
title: Fluid port: button, switch, menu (Phase 0 and 1)
status: active
description: >
  Recorded differences from Fluid Functionalism and Glaze additions for the Button, Switch and Menu (dropdown) ports.
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Recorded differences (Phase 0)

- Menu popup open: FF mounts the popup one frame after the click (React
  effect + Radix popper measure); Glaze starts the same spring in the click's
  frame. The opacity/transform sequence is identical shifted by 16ms. FF's own
  open frames are not repeatable in one theme run.
- Menu close: Ark returns focus to the trigger at close (focus-visible ring
  shows during the exit); Radix returns it when the exiting content unmounts.
- Tick draw on a newly checked/unchecked row: FF's `AnimatePresence` starts the
  path one frame later (4/11 px at 16ms; equal from the next sample).
- Switch: Enter does not toggle (native checkbox semantics in Ark); Radix's
  button toggles on Enter. Button `aria-busy` while loading is a Glaze addition.
- FF's pointer-open first-row highlight races Radix's own focus and is
  intermittent upstream; Glaze always lights the first row two frames after
  opening (the code's stated intent).
- Icon-only buttons follow the density theme (`size.control`); FF's
  `size="icon"` is fixed at 36px and needs `icon-compact`.

- Button, loading and open popup (FF sync): an `aria-busy` button holds its rest fill (no hover or
  press change); a button with `aria-haspopup` (not `dialog`) and `aria-expanded="true"` holds the
  pressed look, as the pointer has left it for the popup.
- Key caps: one look everywhere, 18px tall, 2px corners, mono face, a 8% foreground fill; the
  `inverted` tone (`kbdInverted()`, the Tooltip's shortcut) is a 15% page tint with page-colored
  ink. UI SDK's shortcut parts render one cap for the whole combination, not one per key.

# Glaze additions (Phase 1)

- Switch without `label` renders a bare track (`ariaLabel` names the input); FF
  always renders the labeled row. The labeled row is unchanged and pixel-equal.
- Button keeps a caller's `aria-busy` when not `loading` (StatefulButton drives it).
- Button exposes its surface variables as `buttonVars`
  (`@celados/glaze/tokens/button.stylex`) for app-defined variants in `styles`.
