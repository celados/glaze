---
type: Reference
title: DataTable pattern, development notes
status: active
description: >
  How Glaze's DataTable pattern (patterns/blocks/data-table) was built and why:
  the slices, the data layer's choices, review fixes, lint, stories and tests.
  The copied README in the pattern folder is the consumer's page.
when: Before changing the DataTable pattern, or answering why it works the way it does.
---

# DataTable: development notes

The consumer's page is the pattern's own
[README](../../patterns/blocks/data-table/README.md), copied with the folder. This page
holds what only Glaze needs. Issue: [#382];
the data layer's later move into the library: [#393]
(until then, a fix here is also a fix to carry into each app's copy).

Story: Patterns/Blocks/Data Table; e2e: `tests/storybook/data-table.spec.ts`. Derived from
Fluid Functionalism's `registry/default/data-table.tsx` ([provenance](../provenance.md)).

## Words

Every word the parts show or announce comes from `labels`
([labels.ts](../../patterns/blocks/data-table/labels.ts)): `createDataTable({ labels: zhCNLabels })`, or a partial set
mapped from the app's locale; what is left out stays English. Story: Chinese Labels.

## Lint

Glaze lints this folder with the rules an app applies to it (the `glaze()` preset and
StyleX's `enforce-extension` / `no-legacy-contextual-styles`, `vite.config.ts`), so a copy
passes the app's check. The styles live in `styles.ts` (a `.stylex.ts` file may export only
vars). Hand-styled controls carry `touch.target` for a 44px coarse-pointer hit area.

## Data layer ([table.ts](../../patterns/blocks/data-table/table.ts))

- No `@tanstack/solid-table`: it imports Solid 1 APIs that Solid 2 removed. The table runs
  on TanStack Store (`storeReactivityBindings`) and Solid sees it through one version signal
  the state and options stores bump. Reactive reads go through `dt.track()`, or
  `trackTable(ctx.table)` inside a column definition.
- One fixed feature set keeps the types concrete: sort, global search, column filters,
  visibility, pagination, row selection. A later slice adds features there.
- Rows are keyed by `row.id`, cells by column id. table-core rebuilds every Row and Cell
  when `options.data` changes, and a live query (Convex) returns new objects for unchanged
  rows too, so keying on objects re-rendered every cell on every update: an open ⋯ menu
  closed, an editor lost its popover. A cell's content is rendered once per (row id,
  column id) with a live context whose fields are getters over the latest Row and Cell
  (2026-11-29). The text editor writes the data's value into its field
  from an effect, only while the field isn't focused: a spread re-applies every prop when
  any changes, so a `value` prop would put the data's text over what is being typed.
- `data` returning `undefined` means unknown: `instance.loading()`; the body shows skeleton
  rows, the footer shows a placeholder (no live-region "0 rows"), search and Columns wait.
  An empty array is known to be empty. `NO_ROWS` is one shared empty array, so loading
  never reads as a data change.
- Page: `autoResetPageIndex` is off; a subscription sends the page to 1 when the search,
  a filter or the sort changes, and onto the last page when rows shrink under it.

## Slice 1 (done)

Sort from the header menu (with hide), the global search (collapsible, Escape clears), the
Columns menu, pagination with the count and rows per page, the selection column (the header
box selects every row the search leaves, on every page), the merged selection fill, the
floating selection bar with a ⌘K action menu, the row ⋯ menu, empty and loading states.

The selection bar is `position: sticky` on a zero-height anchor placed right after the
table, not FF's measured `fixed` placement: it floats 20px above the table's foot, or the
viewport's while the foot is below the fold.

## Slice 2 (done)

- **Frozen columns**: `columnPinningFeature`, by default the selection boxes and the first
  data column at the start and the row menus at the end. Offsets come from the drawn header
  cells (a ResizeObserver), not TanStack's nominal sizes, since the table lays out
  automatically. While content passes under them, frozen cells take the page color (the
  selection fill on top) and a hairline marks the frozen edge; at rest they stay clear so
  the fluid hover shows through. Header menu: "Freeze up to here" / "Unfreeze columns".
- **Sticky header**: `maxHeight` caps the scroll box; the header row sits above the body
  rows' layers and draws its own rule.
- **Resize** (`resizeColumns`): an 8px separator on each header's end edge; drag, ← / → by
  16px, double-click resets, 64px at the least. Widths live in `columnSizing`
  (`columnSizingFeature`); `columnResizingFeature` is not registered because the handle is
  DataTable's own.
- **Keyboard**: rows keep table semantics with one roving tab stop (`tabindex` on the row).
  ↑ / ↓ / Home / End move, Shift extends the selection, X or Space selects, Enter runs
  `onRowClick`, PageUp / PageDown turn the page, Escape clears the selection; ArrowDown in
  the search goes to the first row. Cell-level `createGridFocus` is not used: it needs a
  primitive context (`definePrimitive` store and parts) and a full `grid` role; it belongs
  with editable cells (slice 3) if they need cell focus.
- **Shift-click**: on a row's box, sets the range from the last box clicked on the page; on
  a sortable header, adds the column to the sort without opening the menu.
- The seam between touching selected rows is gone: the rule inside a selected block takes
  the fill color.
- The scroll box is a `region` named after the table.

## Slice 3 (done)

- **Editors** ([editor.tsx](../../patterns/blocks/data-table/editor.tsx)): `meta.editor` is `'text'`, `'number'`,
  `'checkbox'` or `{ type: 'select', options }`, active once DataTable has `onCellEdit`
  (`{ row, columnId, value }`; write it back). The editor is the cell itself, always
  there, so a row never changes height: a bare field pulled over the cell's padding (text,
  number), a menu trigger the cell's size with radio rows (select; it shows the column's
  own `cell` rendering, a badge for instance), or the box (checkbox). Text and numbers
  write on Enter or blur; Escape puts the value back; a number that doesn't parse is put
  back. Enter and Escape return focus to the row.
- **Keyboard, the choice made**: no cell-level grid focus. Editors take no tab stop; the
  rows keep the table's one tab stop. Enter on a row with editors goes to its first
  editor (otherwise Enter opens the row), Tab / Shift+Tab move between the row's editors.
  ← / → stay with the text fields' caret.
- **Undo** ([undo.ts](../../patterns/blocks/data-table/undo.ts)): `createUndoableRows(initial, { getId, limit })` gives
  `rows`, `edit` (typing in one cell within 1s is one step), `remove`, `insert`, `apply`,
  `undo` / `redo` / `canUndo` / `canRedo`, `stepCount` / `undoTo`, `lastStep`, `reset`.
  The history is plain variables behind one version signal, so `undoTo` can take several
  steps at once. DataTable's `onUndo` / `onRedo` run on ⌘Z / ⇧⌘Z (Ctrl+Z, Ctrl+Shift+Z,
  Ctrl+Y) while focus is in the table, except inside a text field, whose own undo takes
  back its typing.
- Stories: Editable (Tasks); the Team table's actions and removals are undoable too.

## Live data and links (2026-11-29)

From an app's review: stable cells across data updates (above), unknown data,
`DataTableRowAction.href` / `target` (the row renders as an `<a>` through MenuItem's
`render`; Enter and modifier clicks follow it), and this split of the docs. Stories:
Loading (`data` is `undefined`), Live Updates (Team and Tasks on a query that returns new
objects every second). Solid reactivity warnings in the demo were left as they were.

## Later or never

- Header-cell fluid hover (FF): not built; the header keeps its plain look.
- Grouped (multi-row) headers: DataTable renders one row of leaf headers.
- FF's date, tags and link editors, the creatable select; per-keystroke writes (FF writes
  as you type; here a field writes on Enter or blur, so Escape can cancel).
- The filter-chip builder, saved views, row/column drag reorder (`createReorder`),
  virtualization, sub-rows.
