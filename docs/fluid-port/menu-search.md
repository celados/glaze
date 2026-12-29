---
type: Reference
title: Fluid port: menu search
status: active
description: >
  Menu (dropdown) search and empty-state notes (Phase 2, B3).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

`MenuSearch` and `MenuEmpty`, on `src/motion/fluid/menu-search.ts`.

# Dropdown search

- `DropdownSearch` and `DropdownEmpty` render inside `DropdownContent`, which hosts the field (the host
  context of FF's `useDropdownSearchHost`): typing on the focused popup is redirected into the field (a
  capture listener, Space stays a row key). The field is one stop in the ring of rows (FF eb9a476, 6933733,
  4f4609e, b406d64): no row is lit while it has focus (focusin clears the fluid highlight and Ark's own),
  Enter in it picks nothing (only a row reached by the arrows activates), the arrows hand the keyboard to
  the list, and an arrow off the first or last enabled row (or a disabled row beyond it) returns to the field
  instead of Zag's `loopFocus` wrapping past it; coming back from the bottom scrolls the list to its top.
- **Ark keeps DOM focus on the popup, not on a row.** ArrowDown/Up from the field highlights the first/last
  row, then moves focus to the popup; Radix focuses the row itself. Zag's own keys never see the field's
  keystrokes (`stopPropagation` at the input), and its typeahead skips editable targets.
- A keyboard-lit row (arrowing in from the field, or the open's first row) fades in where it is; only a
  highlight the pointer lights rises from the checked row (FF af31428, `litBy` in `src/motion/fluid/menu.ts`).
  A hover session starts when the pointer, having entered, first moves the highlight (Zag's hover highlight
  included, `claimSession`), not on `mouseenter`.
- The popup's open spring is the Dropdown's (`fluid-dropdown-motion`, Phase 0 recorded difference); the
  search timeline starts once it settled.
