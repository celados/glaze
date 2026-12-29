---
type: Reference
title: Fluid port: select and combobox
status: active
description: >
  Glaze additions and recorded differences of the Select and Combobox ports (Phase 2, A2).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Glaze additions and recorded differences (Phase 2, A2: Select, Combobox)

- Select: `open`/`defaultOpen`/`onOpenChange` are a Glaze addition (FF's select owns
  its open state), and `SelectItem` numbers itself when `index` is omitted. The
  popup keeps FF's two open states: a visual one that starts the exit at once and
  the behavior layer's, released after the exit, so focus returns to the trigger
  after the exit, as Radix does.
- Select (Radix): while open Radix disables pointer events outside the popup, so a
  pointer resting on the trigger loses its hover fill on FF's side only; Ark leaves
  it. The timelines open from the keyboard for that reason.
- Select/Combobox trigger while open: FF holds the active fill (`data-[state=open]:bg-active`);
  Glaze does too (`data-open` on the trigger). It once rested at the transparent colour because
  FF's modal select made the page inert, so the hover fill was lost; that reason no longer holds.
- Select/Combobox focus ring: FF's keyboard ring follows Radix item focus, which
  keeps `:focus-visible` after a keyboard open even for pointer moves. Glaze
  reproduces the rule (seeded from the trigger, earned by navigation keys, kept
  until the popup closes) from the highlight instead of focus. A pointer pick
  leaves `:focus-visible` on FF's trigger (focus inherits it from the item); Ark's
  does not show it. Keyboard picks are equal.
- Combobox: Ark's machine runs fully controlled (value, query, highlight and open
  are Glaze state); FF's keyboard model (arrows loop through the input, Enter picks,
  Backspace removes a chip) is applied on top, and the chevron/clear buttons are
  FF's own. The chevron's name is "Open" as in FF.
- Combobox chips: framer's `layout`, `AnimatePresence mode="popLayout"` and the
  height motion value are replayed by `src/motion/fluid/chips.ts`. Enter/exit
  opacity and scale and the field's height spring are equal to the sample, frame by
  frame, in the traces.
- Timelines: the Combobox and Select popups share FF's open/exit trajectories
  exactly (popup opacity and transform equal per frame). FF's field-height spring,
  measurement-gated overlays and filter reflow start from a `ResizeObserver`
  notification, which used to land before or after the first clock frame depending
  on real-time painting (the reference flipped between repeats). Settled clock steps
  (render-check) deliver it before the frame,
  FF's early variant; Glaze starts the same work at the event.
- A hover highlight whose exit is interrupted by the same session returning
  (a filter that removes and re-adds the lit row) is re-adopted and fades back in,
  as AnimatePresence re-adopts a key; an exit only fades opacity and never stops the
  highlight's travel.
- Popup lists scroll inside FF's ScrollArea (a hover-revealed thumb and a scroll
  fade). Select, Combobox and the Dropdown render the same viewport without those
  two affordances until a ScrollArea ships.

# Sync 2026-11-09 (3699f84 to 2bfb830)

- Transitions list their properties (never `all`): the Select trigger, the Combobox field, InputGroup's field,
  InputCopy, the checkbox and radio squares.
- **Select focus ring after a pointer pick.** The behavior layer hands focus back to the trigger with `focus()`, which
  Chrome reports as `:focus-visible` when the trigger had keyboard focus before. Without a key pressed in the popup,
  the trigger is marked `data-pointer-focus` (ring off) until its next key or blur. Combobox and Menu triggers do not
  do this: their focus returns to an input, or FF does not mark them.
- Combobox: the clear target grows to the field's height, chip removes by the chip's 2px edge; no matches keeps the
  popup height (`held-height.ts`) with the empty message centered.
