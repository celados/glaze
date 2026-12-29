---
type: Reference
title: DataTable
status: active
description: >
  A table that sorts, searches, pages, selects, freezes, resizes and edits in
  place, over TanStack Table v9 (`@tanstack/table-core`) and Glaze's Table,
  Menu, Checkbox, Command and Dialog. A copy-in pattern: this folder is yours.
when: Before using or changing the DataTable in this app.
---

# DataTable

## Install

Copy this folder into the app. It needs `@tanstack/table-core` (v9): add it through your
repo's dependency rules. It reaches Glaze only through `@celados/glaze/*`, and passes an
app's lint (the `glaze()` preset with StyleX's rules) as copied.

## Use

```tsx
import {
	createDataTable,
	DataTable,
	DataTableColumnHeader,
	DataTablePagination,
	DataTableSearch,
	DataTableSelectionBar,
	DataTableSpacer,
	DataTableTitle,
	DataTableToolbar,
	DataTableViewOptions,
	rowActionsColumn,
	selectColumn,
	type DataTableColumnDef,
} from './data-table'

const columns: DataTableColumnDef<Member>[] = [
	selectColumn<Member>(),
	{ accessorKey: 'name', header: (ctx) => <DataTableColumnHeader column={ctx.column} title="Name" /> },
	{
		accessorKey: 'role',
		header: 'Role',
		// Read row fields inside JSX: the cell is rendered once and updates in place.
		cell: (ctx) => <Badge color={roleColor[ctx.row.original.role]}>{ctx.row.original.role}</Badge>,
	},
	rowActionsColumn<Member>((row) => [
		{ value: 'open', label: 'Open', href: `/members/${row.original.id}` },
		{ value: 'remove', label: 'Remove', destructive: true, onSelect: () => remove(row.original.id) },
	]),
]

const dt = createDataTable({
	data: () => members(), // undefined while loading
	columns,
	pageSize: 20,
	getRowId: (m) => m.id,
})

<DataTableToolbar>
	<DataTableTitle>Team</DataTableTitle>
	<DataTableSpacer />
	<DataTableViewOptions table={dt} />
	<DataTableSearch table={dt} placeholder="Search people…" />
</DataTableToolbar>
<DataTable table={dt} aria-label="Team" />
<DataTableSelectionBar table={dt} actions={(rows) => [...]} />
<DataTablePagination table={dt} />
```

## The data contract

- **`data` is an accessor.** It may return new objects on every update (a live query
  does): the table keeps each row by `getRowId` and each cell by column id. Pass
  `getRowId` whenever rows can move, go or come back as new objects.
- **`undefined` means not known yet.** The table shows skeleton rows, the footer counts
  nothing, search and the Columns menu wait. `[]` means known to be empty (the empty
  state). `dt.loading()` reads it.
- **Cell renderers run once per row and column.** The `ctx` they get is live:
  `ctx.row`, `ctx.cell`, `ctx.getValue()` always read the latest row. Read row fields
  inside JSX (`{ctx.row.original.role}`, `color={…ctx.row.original…}`), never at the top
  of the renderer (`const role = ctx.row.original.role` keeps the first value). A
  renderer returns JSX or a function, not a precomputed string. In exchange an open ⋯
  menu, a focused editor or a popover in a cell survives every data update.
- **Table state** (sort, selection, page, …) is read through `dt.track()` inside a
  reactive scope, or `trackTable(ctx.table)` in a column definition. Data changes keep
  the page; search, filters and sort go back to page 1; a page that empties steps back.

## Parts

| Part                                                    | What it is                                                                                                                                                                        | Props                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createDataTable(options)`                              | The table: rows, columns, state.                                                                                                                                                  | `data`, `columns`, `pageSize` (10), `getRowId`, `initialState`, `labels`, `options` (anything `constructTable` takes)                                                                                                                                                                                                                                                              |
| `DataTable`                                             | The table itself.                                                                                                                                                                 | `table`, `aria-label`, `size` (`default` / `compact`), `empty` (`{ title, description, action }`, no rows at all), `emptySearch` (a search or filter leaves nothing; defaults to `labels.noResults` and a Clear search button), `loading` / `loadingRows` (a reload over known rows), `onRowClick`, `maxHeight` (sticky header), `resizeColumns`, `onCellEdit`, `onUndo`, `onRedo` |
| `DataTableColumnHeader`                                 | A header with the column's menu: sort, hide, freeze. Shift-click adds to the sort.                                                                                                | `column`, `title`                                                                                                                                                                                                                                                                                                                                                                  |
| `DataTableTitle`, `DataTableToolbar`, `DataTableSpacer` | The toolbar row.                                                                                                                                                                  | `as` (`h1` / `h2` / `h3`)                                                                                                                                                                                                                                                                                                                                                          |
| `DataTableSearch`                                       | One search over every column; folds into a button.                                                                                                                                | `table`, `placeholder`, `collapsible` (true), `width` (224)                                                                                                                                                                                                                                                                                                                        |
| `DataTableViewOptions`                                  | The Columns menu: show and hide. Lists accessor columns and display (cell-only) columns that have `meta.label`.                                                                   | `table`, `label`                                                                                                                                                                                                                                                                                                                                                                   |
| `DataTablePagination`                                   | The count, rows per page, the arrows.                                                                                                                                             | `table`, `pageSizes` (`[10, 20, 50]`, `[]` hides)                                                                                                                                                                                                                                                                                                                                  |
| `DataTableSelectionBar`                                 | The floating bar over selected rows (the ones the search leaves), ⌘K for its actions, Escape clears. Place it right after `DataTable`.                                            | `table`, `actions` (list or `(rows) => list`), `shortcut` (`mod+k`, `null` binds none)                                                                                                                                                                                                                                                                                             |
| `selectColumn()`                                        | A first column of boxes; the header box selects every row the search leaves; a press dragged down the boxes selects (or clears) the run it covers.                                |                                                                                                                                                                                                                                                                                                                                                                                    |
| `rowActionsColumn(actions, label?)`                     | A last column of ⋯ menus. An action is `{ value, label, icon?, destructive?, disabled?, onSelect?, href?, target? }`; with `href` it is a link.                                   |                                                                                                                                                                                                                                                                                                                                                                                    |
| `createUndoableRows(initial, { getId, limit })`         | Rows with undo: `rows`, `edit`, `remove`, `insert`, `apply`, `undo`, `redo`, `canUndo`, `canRedo`, `stepCount`, `undoTo`, `lastStep`, `reset`. Pass `undo` / `redo` to DataTable. |                                                                                                                                                                                                                                                                                                                                                                                    |

Keyboard: the rows hold one tab stop. ↑ / ↓ / Home / End move, Shift extends the selection,
X or Space selects, Enter opens the row (or goes to its first editor), PageUp / PageDown turn
the page, Escape clears the selection, ⌘Z / ⇧⌘Z undo and redo through `onUndo` / `onRedo`.

## Column meta

On a column's `meta`:

| Key      | What it does                                                                                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`  | The column's name in menus and the editors' accessible names. Defaults to a string header, then the id.                                                                                                                                            |
| `lines`  | `1` keeps the text on one line, `2` stops after two, `'wrap'` lets it run.                                                                                                                                                                         |
| `align`  | `'end'` for numbers.                                                                                                                                                                                                                               |
| `width`  | Any CSS length.                                                                                                                                                                                                                                    |
| `editor` | `'text'`, `'number'`, `'checkbox'` or `{ type: 'select', options }`: edits the cell in place once DataTable has `onCellEdit({ row, columnId, value })`. Write the value back to your data. Enter or leaving the field writes, Escape puts it back. |

The selection boxes and the first data column freeze at the start and the ⋯ column at the
end while the table scrolls sideways (`initialState.columnPinning` overrides).

## Words

Every word the parts show or announce comes from `labels` ([labels.ts](labels.ts)):
`createDataTable({ labels: zhCNLabels })`, or a partial set mapped from the app's locale;
what is left out stays English.
