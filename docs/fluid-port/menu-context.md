---
type: Reference
title: Fluid port: context menu
status: active
description: >
  MenuContextTrigger: the FF dropdown popup opened at the pointer.
when: >
  Changing MenuContextTrigger or the Menu root's positioning, or reviewing the context menu story.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T18:00:00+08:00 }
---

FF has no context menu. `MenuContextTrigger` (`menu`) puts Ark's `Menu.ContextTrigger` under the
FF dropdown popup unchanged (rows, fluid hover, merged selection, spring); it replaces beUI's
`ContextMenu`, which is deleted with its React twin, motion and styles.

- **Opening.** Secondary click and Ark's touch long press (700ms without moving) anchor the popup at
  the pointer (`anchorPoint`). The keyboard's ContextMenu key and Shift+F10 dispatch a `contextmenu`
  at the region's top-left corner, because browsers disagree on whether and where the keyboard fires
  one; the native menu is suppressed.
- **Gutter.** With a context trigger mounted, the root's gutter is 2px instead of 6px, so the press
  that opened the menu never releases on a row. Ark pulls the popup 4px left of the pointer.
- **Focus.** Ark restores no focus after a menu opened at a point; opened from the keyboard, focus
  returns to the region a frame after the close (`afterClose` on the menu state).
- **Name.** Ark labels the popup by its trigger, which for a context region is its whole text;
  `MenuContent`'s `aria-label` now wins over that `aria-labelledby`.
- Shortcut hints, a destructive tone and checkbox/radio rows came in wave 2 for every menu
  ([menu-rows](menu-rows.md)). Not carried over from beUI: the message animation of the demo.
