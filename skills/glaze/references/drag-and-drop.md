---
type: Guide
title: Drag and drop with Glaze
description: >
  UI SDK's drag-and-drop behaviors (createReorder, createTreeReorder, createTransfer, bindDrag)
  own what moves, the keyboard path and the announcements; @celados/glaze/stylex/dnd and
  motion/dnd draw every state. Which behavior state maps to which style function, the Move menu,
  and the traps.
---

# Who owns what

UI SDK is Glaze's behavior layer, drag and drop included. Its behaviors keep a draft order while
an item moves, commit it through the primitive's change on drop, give every drag a keyboard path
(Space picks up, arrows move, Space drops, Escape cancels) and announce each step. Glaze draws the
states. Do not add a drag-and-drop library (Pragmatic drag and drop, dnd-kit, SortableJS) beside
it: a second focus, keyboard and announcement model.

| Need | Behavior (`@ui-sdk/core`) | Sink tile |
| --- | --- | --- |
| Reorder a list or a wrapping grid; move a selection together | `createReorder` (`orientation`, `group`, `preview`) | `motion-layers`, `motion-palette` |
| Reorder an outline: rows and subtrees, depth by sideways drag | `createTreeReorder` | `motion-outline` |
| Move cards between lists, with rules | `createTransfer` (`accepts`, `order`) | `motion-board` |
| A drag of your own (a file onto a target, a scrubber, a sidebar edge) | `bindDrag`, `dragThreshold`, `bindDragPreview`, `createAutoScroll` | `motion-tags`, `drag-sidebar` |

The API and the worked examples are UI SDK's drag-and-drop guide
(`apps/docs/content/docs/core/behaviors/drag-and-drop.mdx` at the pinned tag) and
`examples/behaviors/react/reorder-*`, `tree-reorder*`, `transfer*`; [UI SDK](ui-sdk.md) says how
to read them and port a tile.

Glaze's worked compositions are the `patterns/blocks/drag-and-drop/` pattern (story
`Patterns/Blocks/Drag and drop`): a list dragged by handles with a Move menu (`createReorder`), a
board whose cards transfer and whose columns reorder (`createTransfer` beside a horizontal
`createReorder` in one primitive), and a tree whose drafts take no children
(`createTreeReorder`, refused in `set`). Copy from there.

# The visuals

```ts
import {
	dragHandle,
	dragPreview,
	dragSource,
	dropIndicator,
	dropOutline,
	dropTarget,
} from '@celados/glaze/stylex/dnd' // each returns class/style to spread
import { flashMoved } from '@celados/glaze/motion/dnd'
```

Feed each function from the behavior's state, read in the part that draws it:

| Glaze | Draws | From the behavior |
| --- | --- | --- |
| `dragSource({ dragging, grab }, ...yours)` | The placeholder dimmed; `cursor: grab` (`grab: 'delayed'` shows it after 800ms, for dragging as a secondary action) | `reorder.moving(state, key)` / `transfer.moving(state, key)` on the item that stays in the list while a `preview` copy follows the pointer. Without `preview` the item itself follows (`--drag-x` / `--drag-y` on `[data-grabbed]`): lift it, don't dim it |
| `dragPreview({ kind })` | The copy under the pointer: `item` one line, max 280px; `card` lifted on the shadow ladder | The `preview: true` copy, or `bindDragPreview`'s element. It is outside the item's tree: apply the theme on `<html>` |
| `dragHandle({ reveal, active, size })` | A compact ghost `button()` square with the grab cursor; `reveal: 'hover'` shows it on the `dragSource()` hover or focus | The element whose `pointerdown` / `keydown` call the behavior, when the item holds other controls |
| `dropTarget({ state }, ...yours)` | `over`: the selected tint; `group`: soft tint plus focus-ring outline | A transfer list that holds the moving item (`draft.lists[list]` includes `draft.key`, `draft.from !== list`), or your own target under a `bindDrag` |
| `dropIndicator({ edge, gap, indent, terminal, tone })` | A 2px line with the terminal ring, centered in `gap`; `indent` for tree levels; `tone: 'blocked'` in warning | Drags of your own that land between items instead of moving them live. Reorder and transfer move the item itself, so they need no line |
| `dropOutline({ indent, tone })` | A 2px outline inside the item | A drag of your own that drops *into* an item (a folder, a file onto a row) |
| `flashMoved(element)` | The background fades from the selected tint over three `slow` tiers; skipped under reduced motion | After the committed change rendered (in `requestAnimationFrame`), on the moved item, for a drop or a Move menu action |

Extra StyleX styles: for `dropTarget` and `dragSource` they compose _under_ the state (your column
background, the state tint wins); for the others they compose after, as in `button()`.
`dropIndicator` and `dropOutline` go on an empty element inside a `position: relative` item.
`dropTarget` sets `position: relative` and `isolation: isolate` and paints its tint in a
`::before` under the content, so cards inside keep their own surface. Use `terminal: 'inset'` on
an indicator inside a container that clips.

Keep the behavior's structural CSS (`touch-action: none`, `user-select: none` on draggable items,
the `transform: translate(var(--drag-x), var(--drag-y))` on a grabbed item); the look comes from
the table.

# Keyboard and assistive technology

- The behavior's own keyboard path is the primary one; announcements come from its `label` and
  `message` options (`reorderMessage`, `treeReorderMessage` are the defaults to wrap). Write them
  as sentences with the item's name and position.
- An item's `…` menu, or the drag handle when there is no other menu, also offers the moves
  through Glaze `Menu`: Move to top / up / down / to bottom, disabled at the ends, plus "Move to"
  other lists. They call `reorder.move(key, index)` / `transfer.move(key, list, index)`
  (reason `imperative`), then flash the item and keep focus on it (an item that remounted in
  another list needs an explicit `focus()`).
- Name handles after the item: "Reorder Design review".
- A drag handle that is also a Menu trigger opens its menu on the press that starts a drag (UI
  SDK's `MenuTrigger` opens on `pointerdown`): keep the handle and the `…` trigger separate.
- A pointer event already handled with `preventDefault()` does not start a reorder: a checkbox in
  a row handles its own press.
- Keys and presses on a control inside a draggable item (its `…` button, a chevron) belong to
  that control: in the item slot's `keydown` act only when `event.target` is the item, and skip a
  `pointerdown` that starts inside a `button`.
- The `preview` copy takes the background, padding, border and radius the item has at the
  moment of the press as inline styles, so a `[data-drag-preview]` rule cannot change them. Give
  the item an opaque background of its own (a translucent hover tint would make a see-through
  copy) and layer tints over it with `background-image`; shadows, rotation and opacity on
  `[data-drag-preview]` work.
- In Solid, a props object handed to `usePart` is read once: a state class such as
  `dragSource({ dragging })` there is a getter (`get class() { … }`), or it keeps its first value.
