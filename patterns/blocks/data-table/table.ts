// DataTable's data layer: TanStack Table v9 (`@tanstack/table-core`) under
// Solid 2. `@tanstack/solid-table` is not used: it imports Solid 1 APIs that
// Solid 2 no longer exports (#382).
//
// The table runs on TanStack Store (`storeReactivityBindings`), its own
// reactivity; Solid sees it through one version signal that the table's state
// and options stores bump. Reads that should re-run go through `track()`:
//
//   const rows = createMemo(() => (dt.track(), dt.table.getRowModel().rows))
//
// One fixed feature set keeps every type concrete: what slice 1 needs (sort,
// a global text search, per-column filters, visibility, pages, row selection).

import type {
	Cell,
	CellData,
	Column,
	ColumnDef,
	Header,
	Row,
	RowData,
	Table,
	TableFeatures,
	TableOptions,
	TableState,
} from '@tanstack/table-core'

import {
	columnFilteringFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	constructTable,
	createFilteredRowModel,
	createPaginatedRowModel,
	createSortedRowModel,
	filterFn_equals,
	filterFn_includesString,
	globalFilteringFeature,
	rowPaginationFeature,
	rowSelectionFeature,
	rowSortingFeature,
	sortFn_alphanumeric,
	sortFn_basic,
	sortFn_datetime,
	sortFn_text,
	tableFeatures,
} from '@tanstack/table-core'
import { storeReactivityBindings } from '@tanstack/table-core/store-reactivity-bindings'
import {
	createEffect,
	createMemo,
	createSignal,
	onCleanup,
	untrack,
} from 'solid-js'

import { englishLabels, type DataTableLabels } from './labels'

export const dataTableFeatures = tableFeatures({
	coreReactivityFeature: storeReactivityBindings(),
	rowSortingFeature,
	sortedRowModel: createSortedRowModel(),
	sortFns: {
		alphanumeric: sortFn_alphanumeric,
		basic: sortFn_basic,
		datetime: sortFn_datetime,
		text: sortFn_text,
	},
	columnFilteringFeature,
	globalFilteringFeature,
	filteredRowModel: createFilteredRowModel(),
	filterFns: {
		includesString: filterFn_includesString,
		equals: filterFn_equals,
	},
	columnVisibilityFeature,
	rowPaginationFeature,
	paginatedRowModel: createPaginatedRowModel(),
	rowSelectionFeature,
	columnPinningFeature,
	// Widths only: DataTable draws its own resize handle (pointer and keys) and
	// writes `columnSizing`, so `columnResizingFeature` would add nothing.
	columnSizingFeature,
})

export type DataTableFeatures = typeof dataTableFeatures
export type DataTableColumnDef<TData extends RowData, TValue = any> = ColumnDef<
	DataTableFeatures,
	TData,
	TValue
>
export type DataTableRow<TData extends RowData> = Row<DataTableFeatures, TData>
export type DataTableColumn<TData extends RowData> = Column<
	DataTableFeatures,
	TData,
	unknown
>
export type DataTableHeader<TData extends RowData> = Header<
	DataTableFeatures,
	TData,
	unknown
>
export type DataTableCell<TData extends RowData> = Cell<
	DataTableFeatures,
	TData,
	unknown
>
export type DataTableState = TableState<DataTableFeatures>
export type TanStackTable<TData extends RowData> = Table<
	DataTableFeatures,
	TData
>

/** How many lines a column's text takes: `1` cuts to a line, `2` stops after two. */
export type ColumnLines = 1 | 2 | 'wrap'

declare module '@tanstack/table-core' {
	// Glaze's column meta, read by DataTable's parts.
	// oxlint-disable-next-line no-unused-vars -- merged declarations repeat the parameters
	interface ColumnMeta<
		in out TFeatures extends TableFeatures,
		in out TData extends RowData,
		TValue extends CellData = CellData,
	> {
		/** The column's name in the Columns menu. Defaults to its header text or id. */
		label?: string
		/** How many lines the column's text takes. */
		lines?: ColumnLines
		/** The cell's text alignment, `end` for numbers. */
		align?: 'start' | 'end'
		/** The column's width, any CSS length (`'8rem'`, `120`). */
		width?: string | number
		/**
		 * Edits the column in place once DataTable has `onCellEdit`: text, a
		 * number, a checkbox (boolean values) or a select of `options`.
		 */
		editor?: DataTableEditor
	}
}

/** One choice of a select editor: its value, or a value with a label. */
export type DataTableSelectOption = string | { value: string; label: string }

export type DataTableEditor =
	| 'text'
	| 'number'
	| 'checkbox'
	| { type: 'select'; options: readonly DataTableSelectOption[] }

/** A cell's new value, from its editor. Write it back to your data. */
export type DataTableCellEdit<TData extends RowData> = {
	row: DataTableRow<TData>
	columnId: string
	value: unknown
}

export type CreateDataTableOptions<TData extends RowData> = {
	/**
	 * The rows. Pass an accessor so the table follows changes. `undefined`
	 * means not known yet (loading): the table shows skeleton rows, the
	 * footer counts nothing, search and columns wait. An empty array is known
	 * to be empty.
	 */
	data: () => readonly TData[] | undefined
	/** Every word the parts show, English by default (`zhCNLabels` in labels.ts). */
	labels?: Partial<DataTableLabels>
	/** Column definitions. Keep the array stable. */
	columns: DataTableColumnDef<TData>[]
	/** Rows per page. @default 10 */
	pageSize?: number
	/** A row's id; the index by default. Pass one when rows can move or go. */
	getRowId?: (row: TData, index: number) => string
	initialState?: Partial<DataTableState>
	/** Anything else `constructTable` takes, like `enableRowSelection`. */
	options?: Partial<
		Omit<
			TableOptions<DataTableFeatures, TData>,
			'features' | 'data' | 'columns' | 'getRowId' | 'initialState'
		>
	>
}

export type DataTableInstance<TData extends RowData> = {
	/** The TanStack table. Read it inside `track()` for reactivity. */
	readonly table: TanStackTable<TData>
	/** Subscribes the current reactive scope to every change of the table. */
	track(): void
	/** The words the parts show: `labels` over the English defaults. */
	readonly labels: DataTableLabels
	/** Whether the rows are not known yet: `data` returned `undefined`. */
	loading(): boolean
	/**
	 * Focuses the first row of the page; set by a mounted DataTable (the
	 * search's ArrowDown goes there). Returns whether a row took focus.
	 */
	focusFirstRow(): boolean
}

/** The smallest width a resized column takes, in px. */
export const MIN_COLUMN_WIDTH = 64

const defId = <TData extends RowData>(def: DataTableColumnDef<TData>) =>
	def.id ??
	('accessorKey' in def && def.accessorKey !== undefined
		? String(def.accessorKey)
		: undefined)

/**
 * The columns frozen by default: the selection boxes and the first data column
 * on the left, the row menus on the right. They stay put once the table
 * scrolls sideways.
 */
function defaultPinning<TData extends RowData>(
	columns: DataTableColumnDef<TData>[],
) {
	const ids = columns.map(defId)
	const first = ids.find((id) => id !== undefined && !UTILITY_COLUMNS.has(id))
	return {
		start: [
			...(ids.includes('select') ? ['select'] : []),
			...(first ? [first] : []),
		],
		end: ids.includes('actions') ? ['actions'] : [],
	}
}

/** A table built from columns and rows, read reactively through `track()`. */
export function createDataTable<TData extends RowData>(
	options: CreateDataTableOptions<TData>,
): DataTableInstance<TData> {
	const table = constructTable<DataTableFeatures, TData>({
		// A data change (an edit, a removal, an undo) keeps the page; the page
		// resets below only when what the rows are (search, filters, sort) changes.
		autoResetPageIndex: false,
		...options.options,
		features: dataTableFeatures,
		columns: options.columns,
		data: untrack(options.data) ?? NO_ROWS,
		getRowId: options.getRowId,
		globalFilterFn: 'includesString',
		initialState: {
			columnPinning: defaultPinning(options.columns),
			...options.initialState,
			pagination: {
				pageIndex: 0,
				pageSize: options.pageSize ?? 10,
				...options.initialState?.pagination,
			},
		},
	} as TableOptions<DataTableFeatures, TData>)

	const [version, setVersion] = createSignal(0, { equals: false })
	// Back to the first page when the search, a filter or the sort changes;
	// onto the last page there is when rows shrink under it.
	let shape = rowsShape(table)
	let settling = false
	const settlePage = () => {
		if (settling) return
		settling = true
		queueMicrotask(() => {
			settling = false
			const next = rowsShape(table)
			const { pageIndex } = table.store.state.pagination
			if (
				next.sorting !== shape.sorting ||
				next.columnFilters !== shape.columnFilters ||
				next.globalFilter !== shape.globalFilter
			) {
				shape = next
				if (pageIndex !== 0) table.setPageIndex(0)
				return
			}
			const last = Math.max(0, table.getPageCount() - 1)
			if (pageIndex > last) table.setPageIndex(last)
		})
	}
	const bump = () => {
		settlePage()
		setVersion((v) => v + 1)
	}
	const subscriptions = [
		table.store.subscribe(bump),
		table.optionsStore?.subscribe(bump),
	]
	onCleanup(() => {
		for (const subscription of subscriptions) subscription?.unsubscribe()
	})

	createEffect(
		() => options.data() ?? NO_ROWS,
		(data) => {
			if (data !== table.options.data)
				table.setOptions((prev) => ({ ...prev, data }))
		},
	)
	const loading = createMemo(() => options.data() === undefined)

	const instance: DataTableInstance<TData> = {
		table,
		track() {
			version()
		},
		focusFirstRow: () => false,
		loading,
		labels: { ...englishLabels, ...options.labels },
	}
	instances.set(table, instance)
	return instance
}

function rowsShape<TData extends RowData>(table: TanStackTable<TData>) {
	const { sorting, columnFilters, globalFilter } = table.store.state
	return { sorting, columnFilters, globalFilter: globalFilter as unknown }
}

// One empty array for "no rows yet", so loading never reads as a data change.
const NO_ROWS: readonly never[] = []

const instances = new WeakMap<object, DataTableInstance<any>>()

/**
 * Subscribes the current reactive scope to a table met through a column
 * definition's context (`({ table, row }) => …`), where only the TanStack
 * table is at hand.
 */
export function trackTable(table: object): void {
	instances.get(table)?.track()
}

/** The labels of a table met through a column definition's context. */
export function labelsOf(table: object): DataTableLabels {
	return instances.get(table)?.labels ?? englishLabels
}

/** What a header or cell definition renders: a value or a function of its context. */
export function renderDef<TProps>(def: unknown, props: TProps): unknown {
	return typeof def === 'function'
		? (def as (p: TProps) => unknown)(props)
		: def
}

/** The column's name for menus: `meta.label`, a string header, then its id. */
export function columnLabel<TData extends RowData>(
	column: DataTableColumn<TData>,
): string {
	const meta = column.columnDef.meta
	if (meta?.label) return meta.label
	const header = column.columnDef.header
	return typeof header === 'string' ? header : column.id
}

/** Leading and trailing utility columns that never hide, sort or search. */
export const UTILITY_COLUMNS = new Set(['select', 'actions'])
