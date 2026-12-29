import type { IconComponent } from '@celados/glaze/primitives/icon'
import type { JSX } from '@solidjs/web'
import type { RowData } from '@tanstack/table-core'

import { Checkbox } from '@celados/glaze/checkbox'
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandList,
} from '@celados/glaze/command'
import { Dialog, DialogContent, DialogTitle } from '@celados/glaze/dialog'
import {
	IconArrowDown,
	IconArrowLeft,
	IconArrowRight,
	IconArrowUp,
	IconEyeOff,
	IconMoreHorizontal,
	IconPanelLeft,
	IconSearch,
	IconSlidersHorizontal,
	IconX,
} from '@celados/glaze/icons'
import {
	Menu,
	MenuCheckboxItem,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { kbd } from '@celados/glaze/stylex/kbd'
import { skeleton } from '@celados/glaze/stylex/skeleton'
import {
	Table,
	TableBody,
	TableCell,
	TableEmpty,
	TableHead,
	TableHeader,
	TableRow,
} from '@celados/glaze/table'
import { colors } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import { touch } from '@celados/glaze/touch'
import * as stylex from '@stylexjs/stylex'
import { useShortcut, useShortcutHint } from '@ui-sdk/solid/shortcuts'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type {
	DataTableCell,
	DataTableCellEdit,
	DataTableColumn,
	DataTableColumnDef,
	DataTableInstance,
	DataTableRow,
	TanStackTable,
} from './table'

import { startDragSelect } from './drag-select'
import { CellEditor, EDITOR_ATTR } from './editor'
import { englishLabels } from './labels'
import { dataTableStyles as s } from './styles'
import {
	columnLabel,
	MIN_COLUMN_WIDTH,
	renderDef,
	labelsOf,
	trackTable,
	UTILITY_COLUMNS,
} from './table'

export * from './table'
export * from './labels'
export * from './undo'

type Size = 'default' | 'compact'

/** The table's rows (the page the table shows), read reactively. */
function pageRows<TData extends RowData>(dt: DataTableInstance<TData>) {
	return createMemo(
		() => {
			dt.track()
			return dt.table.getRowModel().rows
		},
		{ equals: false },
	)
}

/** Every row the search leaves, on every page, that can be selected. */
function selectableRows<TData extends RowData>(table: TanStackTable<TData>) {
	return table.getFilteredRowModel().flatRows.filter((r) => r.getCanSelect())
}

function selectAllRows<TData extends RowData>(
	table: TanStackTable<TData>,
	value: boolean,
) {
	const rows = selectableRows(table)
	table.setRowSelection((prev) => {
		const next = { ...prev }
		for (const r of rows) {
			if (value) next[r.id] = true
			else delete next[r.id]
		}
		return next
	})
}

function searchValue<TData extends RowData>(
	table: TanStackTable<TData>,
): string {
	const raw = table.store.state.globalFilter as unknown
	return typeof raw === 'string' ? raw : ''
}

const cellLook = <TData extends RowData>(column: DataTableColumn<TData>) => {
	const meta = column.columnDef.meta
	const width = meta?.width
	return [
		column.id === 'select' && s.selectCell,
		column.id === 'actions' && s.actionsCell,
		meta?.align === 'end' && s.alignEnd,
		meta?.lines === 1 && s.lines1,
		width !== undefined &&
			s.width(typeof width === 'number' ? `${width}px` : width),
	]
}

// ── DataTable ────────────────────────────────────────────

export type DataTableEmpty = {
	title?: JSX.Element
	description?: JSX.Element
	action?: JSX.Element
}

export type DataTableProps<TData extends RowData> = {
	/** What `createDataTable` returns. */
	table: DataTableInstance<TData>
	/** Pins every row to 36px or 28px. Omitted, rows follow the size theme. */
	size?: Size
	/** What an empty body says while no search or filter is set: there are no rows. */
	empty?: DataTableEmpty
	/**
	 * What an empty body says while a search or filter leaves nothing. Omitted,
	 * `labels.noResults`; the action defaults to clearing the search.
	 */
	emptySearch?: DataTableEmpty
	/**
	 * A page of skeleton rows in place of the body. `data` returning
	 * `undefined` does the same by itself (and quiets the footer); this is for
	 * a reload over rows already known.
	 */
	loading?: boolean
	/** How many skeleton rows. @default the page size */
	loadingRows?: number
	/** Opens a row on click or Enter. Clicks on its controls stay with them. */
	onRowClick?: (row: DataTableRow<TData>) => void
	/**
	 * Caps the table's height (any CSS length): rows scroll under a sticky
	 * header. Omitted, the table is as tall as its rows.
	 */
	maxHeight?: number | string
	/**
	 * Drag a header's right edge, or press ← / → on it, to set a width (64px at
	 * the least). Double-click resets.
	 */
	resizeColumns?: boolean
	/**
	 * Turns on the columns' `meta.editor` and gets each change. Write `value`
	 * back to your data (`createUndoableRows`' `edit` keeps it undoable).
	 */
	onCellEdit?: (edit: DataTableCellEdit<TData>) => void
	/** ⌘Z (Ctrl+Z) while focus is in the table, outside a field's own text. */
	onUndo?: () => void
	/** ⇧⌘Z (Ctrl+Shift+Z, Ctrl+Y) while focus is in the table. */
	onRedo?: () => void
	/** An accessible name for the table. */
	'aria-label'?: string
}

const SKELETON_WIDTHS = [72, 56, 88, 64, 48, 80, 60]
const RESIZE_STEP = 16
const MAX_COLUMN_WIDTH = 1200
const CONTROL =
	'button, a, input, select, textarea, [role="checkbox"], [role="menuitem"], [role="separator"]'

type Pin = { side: 'start' | 'end'; offset: number; edge: boolean }

/**
 * The table: header, rows, the empty state and the loading rows. Frozen columns
 * (`columnPinning`) stay put while it scrolls sideways; rows take one tab stop
 * and move with the arrow keys.
 */
export function DataTable<TData extends RowData>(props: DataTableProps<TData>) {
	const dt = () => props.table
	const rows = createMemo(() => pageRows(dt()))
	// Frozen columns lead and trail, whatever their place in the column order.
	const headers = createMemo(() => {
		dt().track()
		const t = dt().table
		return [
			...t.getStartLeafHeaders(),
			...t.getCenterLeafHeaders(),
			...t.getEndLeafHeaders(),
		]
	})
	const columnCount = () => headers().length
	const searching = () => {
		dt().track()
		return (
			searchValue(dt().table) !== '' ||
			dt().table.store.state.columnFilters.length > 0
		)
	}
	const selected = (row: DataTableRow<TData> | undefined) => {
		dt().track()
		return !!row?.getIsSelected()
	}
	const loadingRows = () => {
		dt().track()
		return Array.from(
			{
				length: props.loadingRows ?? dt().table.store.state.pagination.pageSize,
			},
			(_, i) => i,
		)
	}
	const clearSearch = () => {
		dt().table.setGlobalFilter('')
		dt().table.resetColumnFilters()
	}

	// ── Frozen columns: offsets measured from the drawn header cells ──
	let scroller: HTMLDivElement | undefined
	const [offsets, setOffsets] = createSignal<Record<string, number>>({})
	const [scrolled, setScrolled] = createSignal({ start: false, end: false })
	const measure = () => {
		if (!scroller) return
		const t = dt().table
		const width = (id: string) =>
			scroller!
				.querySelector<HTMLElement>(`th[data-column-id="${CSS.escape(id)}"]`)
				?.getBoundingClientRect().width ?? 0
		const next: Record<string, number> = {}
		let start = 0
		for (const h of t.getStartLeafHeaders()) {
			next[h.column.id] = start
			start += width(h.column.id)
		}
		let end = 0
		for (const h of [...t.getEndLeafHeaders()].reverse()) {
			next[h.column.id] = end
			end += width(h.column.id)
		}
		// Unchanged offsets keep the same object, so cells don't re-place.
		const prev = offsets()
		const keys = Object.keys(next)
		if (
			keys.length !== Object.keys(prev).length ||
			keys.some((k) => prev[k] !== next[k])
		)
			setOffsets(next)
		const max = scroller.scrollWidth - scroller.clientWidth
		setScrolled({
			start: scroller.scrollLeft > 0,
			end: max > 0 && scroller.scrollLeft < max - 1,
		})
	}
	const pinOf = (column: DataTableColumn<TData>): Pin | undefined => {
		dt().track()
		const side = column.getIsPinned()
		if (!side) return undefined
		const t = dt().table
		const group =
			side === 'start' ? t.getStartLeafHeaders() : t.getEndLeafHeaders()
		// The hairline sits on the frozen edge: the last start column, the first end one.
		const edgeId =
			side === 'start'
				? group[group.length - 1]?.column.id
				: group[0]?.column.id
		return {
			side,
			offset: offsets()[column.id] ?? 0,
			edge: edgeId === column.id && scrolled()[side],
		}
	}
	const sizeOf = (column: DataTableColumn<TData>) => {
		dt().track()
		return dt().table.store.state.columnSizing[column.id]
	}
	/** Inline geometry: the sticky offset and a set width. */
	const place = (
		column: DataTableColumn<TData>,
		layer: number,
	): JSX.CSSProperties | undefined => {
		const pin = pinOf(column)
		const size = sizeOf(column)
		const style: JSX.CSSProperties = {}
		if (pin) {
			style.position = 'sticky'
			style[pin.side === 'start' ? 'left' : 'right'] = `${pin.offset}px`
			style['z-index'] = layer
		}
		if (size !== undefined) {
			style.width = `${size}px`
			style['min-width'] = `${size}px`
			style['max-width'] = `${size}px`
		}
		return Object.keys(style).length ? style : undefined
	}
	createEffect(
		() => {
			dt().track()
			const state = dt().table.store.state
			return [state.columnPinning, state.columnSizing, state.columnVisibility]
		},
		() => {
			requestAnimationFrame(measure)
		},
	)
	onSettled(() => {
		if (!scroller) return
		const observer = new ResizeObserver(() => measure())
		observer.observe(scroller)
		const table = scroller.querySelector('table')
		if (table) observer.observe(table)
		measure()
		return () => observer.disconnect()
	})

	// ── Keyboard: one tab stop on the rows ──
	const [active, setActive] = createSignal(0)
	const rowEls = () =>
		scroller
			? [...scroller.querySelectorAll<HTMLElement>('tbody tr[data-row-id]')]
			: []
	const focusRow = (index: number) => {
		const all = rowEls()
		const el = all[Math.max(0, Math.min(index, all.length - 1))]
		if (!el) return false
		el.focus({ preventScroll: false })
		return true
	}
	props.table.focusFirstRow = () => focusRow(0)
	const afterPage = (index: number) =>
		requestAnimationFrame(() => {
			setActive(Math.min(index, rowEls().length - 1))
			focusRow(index)
		})
	const onKeyDown = (event: KeyboardEvent) => {
		const tr = event.target as HTMLElement
		if (tr.tagName !== 'TR' || !tr.dataset.rowId) return
		const list = rows()()
		const index = list.findIndex((r) => r.id === tr.dataset.rowId)
		const row = list[index]
		if (!row) return
		const t = dt().table
		const move = (to: number) => {
			event.preventDefault()
			const target = list[Math.max(0, Math.min(to, list.length - 1))]
			if (event.shiftKey && target && target !== row) {
				// Shift extends the selection to the row it moves to.
				if (row.getCanSelect()) row.toggleSelected(true)
				if (target.getCanSelect()) target.toggleSelected(true)
			}
			focusRow(to)
		}
		switch (event.key) {
			case 'ArrowDown':
				return move(index + 1)
			case 'ArrowUp':
				return move(index - 1)
			case 'Home':
				return move(0)
			case 'End':
				return move(list.length - 1)
			case 'PageDown':
				event.preventDefault()
				if (t.getCanNextPage()) {
					t.nextPage()
					afterPage(index)
				} else focusRow(list.length - 1)
				return
			case 'PageUp':
				event.preventDefault()
				if (t.getCanPreviousPage()) {
					t.previousPage()
					afterPage(index)
				} else focusRow(0)
				return
			case ' ':
			case 'x':
			case 'X':
				if (event.metaKey || event.ctrlKey || event.altKey) return
				event.preventDefault()
				if (row.getCanSelect()) row.toggleSelected()
				return
			case 'Enter': {
				// A row with editors goes to its first one; otherwise Enter opens it.
				const editor = props.onCellEdit
					? tr.querySelector<HTMLElement>(`[${EDITOR_ATTR}]`)
					: null
				if (editor) {
					event.preventDefault()
					editor.focus()
					return
				}
				if (!props.onRowClick) return
				event.preventDefault()
				props.onRowClick(row)
				return
			}
			case 'Escape':
				if (Object.keys(t.store.state.rowSelection).length === 0) return
				event.preventDefault()
				t.resetRowSelection()
				return
		}
	}
	const open = (event: MouseEvent, row: DataTableRow<TData>) => {
		if (!props.onRowClick) return
		// A press on a control in the row stays with the control; the box's
		// whole cell (and the row menu's) counts as its control.
		const target = event.target as Element
		if (target.closest(CONTROL)) return
		const column =
			target.closest<HTMLElement>('td[data-column-id]')?.dataset.columnId
		if (column && UTILITY_COLUMNS.has(column)) return
		props.onRowClick(row)
	}
	const rowFocus = stylex.props(s.rowFocus).class
	// Undo and redo from anywhere in the table, except inside a text field,
	// whose own undo takes back its typing.
	const onHistoryKeys = (event: KeyboardEvent) => {
		if (!(event.metaKey || event.ctrlKey) || event.altKey) return
		if ((event.target as Element).closest('input, textarea, [contenteditable]'))
			return
		const key = event.key.toLowerCase()
		const redo =
			(key === 'z' && event.shiftKey) ||
			(key === 'y' && event.ctrlKey && !event.metaKey)
		const run = redo ? props.onRedo : key === 'z' ? props.onUndo : undefined
		if (!run) return
		event.preventDefault()
		run()
	}
	const editorOf = (column: DataTableColumn<TData>) =>
		props.onCellEdit ? column.columnDef.meta?.editor : undefined
	// A cell's content is rendered once per (row id, column id) and handed a
	// live context: its fields read the latest Row and Cell, which table-core
	// rebuilds on every data change (and a live query returns new objects even
	// for unchanged rows). So an open menu or a focused editor in a cell stays
	// put, and `ctx.row.original.x` read inside JSX updates in place.
	const liveContext = (cell: () => DataTableCell<TData>) =>
		({
			get cell() {
				return cell()
			},
			get row() {
				return cell().row
			},
			get column() {
				return cell().column
			},
			get table() {
				return dt().table
			},
			getValue: () => cell().getValue(),
			renderValue: () => cell().renderValue(),
		}) as unknown as ReturnType<DataTableCell<TData>['getContext']>
	const renderOnce = (
		column: DataTableColumn<TData>,
		ctx: ReturnType<DataTableCell<TData>['getContext']>,
	) =>
		untrack(
			() =>
				renderDef(
					column.columnDef.cell ??
						// The default shows the value, read live.
						((c: { getValue: () => unknown }) =>
							(() => c.getValue()) as unknown as JSX.Element),
					ctx,
				) as JSX.Element,
		)

	return (
		// The table scrolls in Glaze's ScrollArea (FF's data table): sideways,
		// and down with maxHeight, under the sticky header.
		<ScrollArea
			data-slot="data-table-scroll"
			styles={[
				s.scroll,
				props.maxHeight !== undefined &&
					s.maxHeight(
						typeof props.maxHeight === 'number'
							? `${props.maxHeight}px`
							: props.maxHeight,
					),
			]}
		>
			<ScrollAreaViewport
				ref={scroller}
				// The scroller, named after the table.
				role="region"
				aria-label={props['aria-label']}
				onScroll={measure}
				onKeyDown={onHistoryKeys}
				styles={s.viewport}
			>
				<ScrollAreaContent>
					<Table size={props.size} aria-label={props['aria-label']}>
						<TableHeader>
							<TableRow
								// Above the body rows' own layers, so rows scroll under it.
								style={{ position: 'relative', 'z-index': 20 }}
							>
								<For each={headers()}>
									{(header) => {
										const view = {
											get pin() {
												return pinOf(header.column)
											},
											get resizable() {
												return (
													!!props.resizeColumns &&
													!UTILITY_COLUMNS.has(header.column.id)
												)
											},
										}
										return (
											<TableHead
												colSpan={header.colSpan}
												data-column-id={header.column.id}
												styles={[
													...cellLook(header.column),
													props.maxHeight !== undefined && s.stickyHead,
													(!!view.pin || props.maxHeight !== undefined) &&
														s.headBackdrop,
													view.resizable && s.resizableHead,
													!!view.pin?.edge &&
														(view.pin.side === 'start'
															? s.edgeStart
															: s.edgeEnd),
												]}
												style={place(header.column, 3)}
												aria-sort={(() => {
													dt().track()
													const sorted = header.column.getIsSorted()
													return sorted === 'asc'
														? 'ascending'
														: sorted === 'desc'
															? 'descending'
															: undefined
												})()}
											>
												{header.isPlaceholder
													? null
													: (renderDef(
															header.column.columnDef.header,
															header.getContext(),
														) as JSX.Element)}
												<Show when={view.resizable}>
													<ResizeHandle
														label={dt().labels.resizeColumn(
															columnLabel(header.column),
														)}
														size={sizeOf(header.column)}
														onSize={(width) =>
															dt().table.setColumnSizing((prev) => ({
																...prev,
																[header.column.id]: Math.min(
																	MAX_COLUMN_WIDTH,
																	Math.max(MIN_COLUMN_WIDTH, Math.round(width)),
																),
															}))
														}
														onReset={() =>
															dt().table.setColumnSizing((prev) => {
																const next = { ...prev }
																delete next[header.column.id]
																return next
															})
														}
													/>
												</Show>
											</TableHead>
										)
									}}
								</For>
							</TableRow>
						</TableHeader>
						<TableBody onKeyDown={onKeyDown}>
							<Show
								when={!props.loading && !dt().loading()}
								fallback={
									<For each={loadingRows()}>
										{(i) => (
											<TableRow aria-hidden="true">
												<For each={headers()}>
													{(header, c) => (
														<TableCell
															styles={cellLook(header.column)}
															style={place(header.column, 2)}
														>
															<Show
																when={!UTILITY_COLUMNS.has(header.column.id)}
															>
																<span
																	{...skeleton(
																		{},
																		s.skeletonBar,
																		s.skeletonWidth(
																			SKELETON_WIDTHS[
																				(i + c()) % SKELETON_WIDTHS.length
																			]!,
																		),
																	)}
																/>
															</Show>
														</TableCell>
													)}
												</For>
											</TableRow>
										)}
									</For>
								}
							>
								<Show
									when={rows()().length > 0}
									fallback={
										<TableEmpty
											columns={columnCount()}
											rows={Math.min(
												dt().table.store.state.pagination.pageSize,
												5,
											)}
											title={
												searching()
													? (props.emptySearch?.title ?? dt().labels.noResults)
													: (props.empty?.title ?? dt().labels.noResults)
											}
											description={
												searching()
													? props.emptySearch?.description
													: props.empty?.description
											}
											action={
												searching()
													? (props.emptySearch?.action ?? (
															<button
																type="button"
																{...button({ variant: 'secondary' })}
																onClick={clearSearch}
															>
																{dt().labels.clearSearch}
															</button>
														))
													: props.empty?.action
											}
										/>
									}
								>
									<For each={rows()()} keyed={(row) => row.id}>
										{(row, index) => {
											// Members, not same-scope arrows: StyleX inlines the latter at build time.
											const view = {
												get selected() {
													return selected(row())
												},
												get joinTop() {
													return selected(rows()()[index() - 1])
												},
												get joinBottom() {
													return selected(rows()()[index() + 1])
												},
												get cells() {
													return headers().length
												},
												get scrolledAny() {
													return scrolled().start || scrolled().end
												},
											}
											return (
												<TableRow
													index={index()}
													data-row-id={row().id}
													data-selected={view.selected ? '' : undefined}
													tabindex={
														Math.min(active(), rows()().length - 1) === index()
															? 0
															: -1
													}
													class={rowFocus}
													// A selected block reads as one fill: the rule inside it
													// takes the fill too, so no seam shows.
													style={
														view.selected && view.joinBottom
															? { 'border-bottom-color': colors.selectedFill }
															: undefined
													}
													onFocusIn={() => setActive(index())}
													onClick={(event) => open(event, row())}
												>
													<For
														each={headers()}
														keyed={(header) => header.column.id}
													>
														{(header, c) => {
															// Keyed by column id: the latest Cell, not a new cell.
															const cell = createMemo(
																() =>
																	row().getAllCellsByColumnId()[
																		header().column.id
																	]!,
															)
															const ctx = liveContext(cell)
															const column = untrack(() => header().column)
															let content: JSX.Element | undefined
															const rendered = () =>
																(content ??= renderOnce(column, ctx))
															const pin = {
																get on() {
																	return pinOf(cell().column)
																},
															}
															return (
																<TableCell
																	styles={[
																		...cellLook(cell().column),
																		!!props.onRowClick && s.clickable,
																		view.selected && s.selectedCell,
																		view.selected &&
																			c() === 0 &&
																			s.selectedFirst,
																		view.selected &&
																			c() === view.cells - 1 &&
																			s.selectedLast,
																		view.selected && view.joinTop && s.joinTop,
																		view.selected &&
																			view.joinBottom &&
																			s.joinBottom,
																		// While content passes under a frozen cell it
																		// takes the page color, the selection fill on top.
																		!!pin.on &&
																			view.scrolledAny &&
																			s.pinnedBackdrop,
																		!!pin.on &&
																			view.scrolledAny &&
																			view.selected &&
																			s.pinnedSelected,
																		!!pin.on?.edge &&
																			(pin.on.side === 'start'
																				? s.edgeStart
																				: s.edgeEnd),
																	]}
																	style={place(cell().column, 2)}
																	data-column-id={cell().column.id}
																>
																	<Show
																		when={editorOf(cell().column)}
																		fallback={rendered()}
																	>
																		{(editor) => (
																			<CellEditor
																				editor={editor()}
																				value={cell().getValue()}
																				label={columnLabel(cell().column)}
																				display={
																					column.columnDef.cell
																						? rendered()
																						: undefined
																				}
																				onCommit={(value) =>
																					props.onCellEdit?.({
																						row: row(),
																						columnId: cell().column.id,
																						value,
																					})
																				}
																			/>
																		)}
																	</Show>
																</TableCell>
															)
														}}
													</For>
												</TableRow>
											)
										}}
									</For>
								</Show>
							</Show>
						</TableBody>
					</Table>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
			<ScrollAreaScrollbar orientation="horizontal" />
			<ScrollAreaCorner />
		</ScrollArea>
	)
}

/**
 * An 8px grab strip over the header's end edge, its full height, showing a
 * 1px rule on hover, focus and drag. A separator, so the keyboard sizes it too.
 */
function ResizeHandle(props: {
	label: string
	size: number | undefined
	onSize: (width: number) => void
	onReset: () => void
}) {
	const [dragging, setDragging] = createSignal(false)
	const view = {
		get dragging() {
			return dragging()
		},
	}
	const widthOf = (el: HTMLElement) =>
		props.size ?? el.closest('th')?.getBoundingClientRect().width ?? 0
	// The width as drawn when no size is set, so the separator always has a value.
	const [drawn, setDrawn] = createSignal(0)
	let handle: HTMLDivElement | undefined
	onSettled(() => {
		const th = handle?.closest('th')
		if (!th) return
		const observer = new ResizeObserver(() =>
			setDrawn(th.getBoundingClientRect().width),
		)
		observer.observe(th)
		return () => observer.disconnect()
	})
	return (
		<div
			ref={handle}
			role="separator"
			aria-orientation="vertical"
			aria-label={props.label}
			aria-valuemin={MIN_COLUMN_WIDTH}
			aria-valuenow={Math.round(props.size ?? drawn())}
			aria-valuemax={MAX_COLUMN_WIDTH}
			tabindex={0}
			data-resizing={dragging() ? '' : undefined}
			{...stylex.props(
				touch.target,
				s.resizeHandle,
				view.dragging && s.resizeHandleActive,
			)}
			onPointerDown={(event) => {
				if (event.button !== 0) return
				event.preventDefault()
				event.stopPropagation()
				const el = event.currentTarget
				const start = widthOf(el)
				const x0 = event.clientX
				el.setPointerCapture(event.pointerId)
				setDragging(true)
				const onMove = (e: PointerEvent) => props.onSize(start + e.clientX - x0)
				const onUp = () => {
					setDragging(false)
					el.removeEventListener('pointermove', onMove)
					el.removeEventListener('pointerup', onUp)
					el.removeEventListener('pointercancel', onUp)
				}
				el.addEventListener('pointermove', onMove)
				el.addEventListener('pointerup', onUp)
				el.addEventListener('pointercancel', onUp)
			}}
			onClick={(event) => event.stopPropagation()}
			onDblClick={() => props.onReset()}
			onKeyDown={(event) => {
				if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
				if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
					return
				event.preventDefault()
				event.stopPropagation()
				props.onSize(
					widthOf(event.currentTarget) +
						(event.key === 'ArrowLeft' ? -RESIZE_STEP : RESIZE_STEP),
				)
			}}
		/>
	)
}

// ── Column header ────────────────────────────────────────

export type DataTableColumnHeaderProps<TData extends RowData> = {
	column: DataTableColumn<TData>
	/** The label. Sorts from its menu when the column can. */
	title: string
}

/**
 * A header that opens its column's menu: sort either way, clear the sort, hide
 * the column. The arrow turns over for descending instead of swapping glyphs.
 */
export function DataTableColumnHeader<TData extends RowData>(
	props: DataTableColumnHeaderProps<TData>,
) {
	const labels = () => labelsOf(tableOf(props.column))
	const view = createMemo(() => {
		trackTable(tableOf(props.column))
		const table = tableOf(props.column) as TanStackTable<TData>
		const start = table.store.state.columnPinning.start ?? []
		return {
			sorted: props.column.getIsSorted(),
			canSort: props.column.getCanSort(),
			canHide: props.column.getCanHide(),
			canPin:
				props.column.getCanPin() &&
				props.column.getIsPinned() !== 'end' &&
				!UTILITY_COLUMNS.has(props.column.id),
			frozenHere: start[start.length - 1] === props.column.id,
		}
	})
	// Freeze every column up to this one; unfreeze leaves the selection boxes.
	const freeze = () => {
		const table = tableOf(props.column) as TanStackTable<TData>
		if (view().frozenHere) {
			table.setColumnPinning((old) => ({
				...old,
				start: (old.start ?? []).filter((id) => id === 'select'),
			}))
			return
		}
		const end = new Set(table.store.state.columnPinning.end ?? [])
		const ids = [
			...table.getStartLeafHeaders(),
			...table.getCenterLeafHeaders(),
		]
			.map((h) => h.column.id)
			.filter((id) => !end.has(id))
		table.setColumnPinning((old) => ({
			...old,
			start: ids.slice(0, ids.indexOf(props.column.id) + 1),
		}))
	}
	// Shift-click adds the column to the sort instead of opening the menu.
	const shiftSort = (element: HTMLElement) => {
		const stop = (event: MouseEvent) => {
			if (!event.shiftKey || !view().canSort) return
			event.preventDefault()
			event.stopPropagation()
			if (event.type === 'click') props.column.toggleSorting(undefined, true)
		}
		element.addEventListener('pointerdown', stop as EventListener, true)
		element.addEventListener('mousedown', stop, true)
		element.addEventListener('click', stop, true)
	}
	const [open, setOpen] = createSignal(false)
	const state = {
		get sorted() {
			return view().sorted
		},
	}
	const label = () => (
		<>
			<span {...stylex.props(s.headerLabel)}>{props.title}</span>
			<Show when={view().canSort}>
				<span aria-hidden="true" {...stylex.props(s.sortSlot)}>
					<span
						{...stylex.props(
							s.sortArrow,
							!state.sorted && s.sortHidden,
							state.sorted === 'desc' && s.sortDesc,
						)}
					>
						<IconArrowUp size={14} />
					</span>
				</span>
			</Show>
		</>
	)
	return (
		<Show when={view().canSort || view().canHide} fallback={props.title}>
			<Menu
				open={open()}
				onOpenChange={setOpen}
				onAction={(value) => {
					if (value === 'asc') props.column.toggleSorting(false)
					else if (value === 'desc') props.column.toggleSorting(true)
					else if (value === 'clear') props.column.clearSorting()
					else if (value === 'hide') props.column.toggleVisibility(false)
					else if (value === 'freeze') freeze()
				}}
			>
				<span ref={shiftSort} {...stylex.props(s.headerTrigger)}>
					<MenuTrigger
						render={(trigger) => (
							<button
								{...trigger}
								type="button"
								{...stylex.props(touch.target, s.headerButton)}
							>
								{label()}
							</button>
						)}
					/>
				</span>
				<MenuContent align="start" sideOffset={6}>
					<Show when={view().canSort}>
						<MenuItem
							value="asc"
							label={labels().sortAscending}
							icon={IconArrowUp}
						/>
						<MenuItem
							value="desc"
							label={labels().sortDescending}
							icon={IconArrowDown}
						/>
						<Show when={view().sorted}>
							<MenuItem value="clear" label={labels().clearSort} icon={IconX} />
						</Show>
					</Show>
					<Show when={view().canHide}>
						<MenuItem
							value="hide"
							label={labels().hideColumn}
							icon={IconEyeOff}
						/>
					</Show>
					<Show when={view().canPin}>
						<MenuItem
							value="freeze"
							label={
								view().frozenHere
									? labels().unfreezeColumns
									: labels().freezeColumns
							}
							icon={IconPanelLeft}
						/>
					</Show>
				</MenuContent>
			</Menu>
		</Show>
	)
}

// TanStack columns hold their table; the WeakMap in table.ts is keyed by it.
const tableOf = (column: { table?: unknown; _table?: unknown }) =>
	(column.table ?? column._table) as object

// ── Ready-made columns ───────────────────────────────────

// The row a shift-click range starts from, per table.
const selectionAnchors = new WeakMap<object, string>()

/**
 * A first column of checkboxes. The header box selects every row the search
 * leaves, on every page (a dash while only some are).
 */
export function selectColumn<
	TData extends RowData,
>(): DataTableColumnDef<TData> {
	return {
		id: 'select',
		enableSorting: false,
		enableHiding: false,
		enableGlobalFilter: false,
		header: (ctx) => {
			const state = createMemo(() => {
				trackTable(ctx.table)
				const rows = selectableRows(ctx.table)
				const all = rows.length > 0 && rows.every((r) => r.getIsSelected())
				return { all, some: !all && rows.some((r) => r.getIsSelected()) }
			})
			return (
				<span {...stylex.props(s.selectHit)}>
					<Checkbox
						aria-label={labelsOf(ctx.table).selectAllRows}
						checked={
							state().all ? true : state().some ? 'indeterminate' : false
						}
						onCheckedChange={() => selectAllRows(ctx.table, !state().all)}
					/>
				</span>
			)
		},
		cell: (ctx) => {
			const state = createMemo(() => {
				trackTable(ctx.table)
				return {
					checked: ctx.row.getIsSelected(),
					can: ctx.row.getCanSelect(),
				}
			})
			// Shift-click sets every row from the last one clicked (on this page)
			// to this one, to this row's new state; a press dragged down the boxes
			// selects (or clears) the run it covers.
			const range = (element: HTMLElement) => {
				element.addEventListener('pointerdown', (event) =>
					startDragSelect(event, ctx.table, ctx.row, (id) =>
						selectionAnchors.set(ctx.table, id),
					),
				)
				element.addEventListener(
					'click',
					(event) => {
						const anchor = selectionAnchors.get(ctx.table)
						const page = ctx.table.getRowModel().rows
						const from = page.findIndex((r) => r.id === anchor)
						const to = page.findIndex((r) => r.id === ctx.row.id)
						selectionAnchors.set(ctx.table, ctx.row.id)
						if (!event.shiftKey || from < 0 || to < 0 || from === to) return
						event.preventDefault()
						event.stopPropagation()
						const value = !ctx.row.getIsSelected()
						const [a, b] = from < to ? [from, to] : [to, from]
						ctx.table.setRowSelection((prev) => {
							const next = { ...prev }
							for (const r of page.slice(a, b + 1)) {
								if (!r.getCanSelect()) continue
								if (value) next[r.id] = true
								else delete next[r.id]
							}
							return next
						})
					},
					true,
				)
			}
			return (
				<span ref={range} {...stylex.props(s.selectHit, s.dragHit)}>
					<Checkbox
						aria-label={labelsOf(ctx.table).selectRow}
						checked={state().checked}
						disabled={!state().can}
						onCheckedChange={(checked) =>
							ctx.row.toggleSelected(checked === true)
						}
					/>
				</span>
			)
		},
	}
}

export type DataTableRowAction = {
	value: string
	label: string
	icon?: IconComponent
	destructive?: boolean
	disabled?: boolean
	/** Runs when the action is picked. A link action may leave it out. */
	onSelect?: () => void
	/** Makes the row a link (`<a href>`): Enter and clicks follow it, modifier keys too. */
	href?: string
	/** The link's target, e.g. `_blank` (which also sets `rel="noopener"`). */
	target?: string
}

export type DataTableRowActionsProps = {
	actions: DataTableRowAction[]
	/** The ⋯ button's accessible name. @default "Row actions" */
	label?: string
}

/** The ⋯ menu in a row. */
export function DataTableRowActions(props: DataTableRowActionsProps) {
	const label = () => props.label ?? englishLabels.rowActions
	return (
		<Menu
			onAction={(value) =>
				props.actions.find((a) => a.value === value)?.onSelect?.()
			}
		>
			<MenuTrigger
				render={(trigger) => (
					<button
						{...trigger}
						type="button"
						aria-label={label()}
						{...button({ variant: 'ghost', iconOnly: true, size: 'compact' })}
					>
						<IconMoreHorizontal size={16} />
					</button>
				)}
			/>
			<MenuContent align="end" sideOffset={4}>
				{/* Keyed by value: a live row's new action objects keep their rows. */}
				<For each={props.actions} keyed={(action) => action.value}>
					{(action) => (
						<MenuItem
							value={action().value}
							label={action().label}
							icon={action().icon}
							destructive={action().destructive}
							disabled={action().disabled}
							render={
								action().href === undefined
									? undefined
									: (item) => (
											<a
												{...item}
												href={action().href}
												target={action().target}
												rel={
													action().target === '_blank' ? 'noopener' : undefined
												}
											/>
										)
							}
						/>
					)}
				</For>
			</MenuContent>
		</Menu>
	)
}

/** A last column of ⋯ menus; `actions(row)` lists the row's actions. */
export function rowActionsColumn<TData extends RowData>(
	actions: (row: DataTableRow<TData>) => DataTableRowAction[],
	label?: string,
): DataTableColumnDef<TData> {
	return {
		id: 'actions',
		enableSorting: false,
		enableHiding: false,
		enableGlobalFilter: false,
		header: () => null,
		cell: (ctx) => (
			<DataTableRowActions
				actions={actions(ctx.row)}
				label={label ?? labelsOf(ctx.table).rowActions}
			/>
		),
	}
}

// ── Toolbar parts ────────────────────────────────────────

export type DataTableTitleProps = {
	/** The heading level. Use a lower one under a page that has an h1. @default "h2" */
	as?: 'h1' | 'h2' | 'h3'
	children: JSX.Element
}

/** The table's name on the toolbar's row. */
export function DataTableTitle(props: DataTableTitleProps) {
	const attrs = () => stylex.props(s.title)
	return (
		<Show
			when={props.as === 'h1'}
			fallback={
				<Show
					when={props.as === 'h3'}
					fallback={<h2 {...attrs()}>{props.children}</h2>}
				>
					<h3 {...attrs()}>{props.children}</h3>
				</Show>
			}
		>
			<h1 {...attrs()}>{props.children}</h1>
		</Show>
	)
}

/** Pushes what follows to the toolbar's end. */
export function DataTableToolbar(props: { children: JSX.Element }) {
	return <div {...stylex.props(s.toolbar)}>{props.children}</div>
}

export function DataTableSpacer() {
	return <span {...stylex.props(s.spacer)} />
}

export type DataTableSearchProps<TData extends RowData> = {
	table: DataTableInstance<TData>
	/** @default "Search…" Also the field's accessible name. */
	placeholder?: string
	/** Rests as a search button that opens into the field. @default true */
	collapsible?: boolean
	/** The open field's width, in px. @default 224 */
	width?: number
}

/**
 * A search over every column. Collapsible, it rests as a button and folds
 * back when emptied and left; Escape clears it.
 */
export function DataTableSearch<TData extends RowData>(
	props: DataTableSearchProps<TData>,
) {
	let field: HTMLInputElement | undefined
	let trigger: HTMLButtonElement | undefined
	const [open, setOpen] = createSignal(false)
	const value = () => {
		props.table.track()
		return searchValue(props.table.table)
	}
	const collapsible = () => props.collapsible ?? true
	const view = {
		get expanded() {
			return !collapsible() || open() || value() !== ''
		},
	}
	const placeholder = () => props.placeholder ?? props.table.labels.search
	const label = () => placeholder().replace(/…$/, '')
	const setValue = (next: string) => {
		props.table.table.setGlobalFilter(next)
		props.table.table.setPageIndex(0)
	}
	return (
		<span
			data-slot="data-table-search"
			{...stylex.props(
				s.search,
				s.searchWidth(view.expanded ? (props.width ?? 224) : 36),
			)}
		>
			<IconSearch
				size={16}
				aria-hidden="true"
				{...stylex.props(s.searchIcon)}
			/>
			<Show when={!view.expanded}>
				<Tooltip>
					<TooltipTrigger
						render={(tip) => (
							<button
								{...tip}
								ref={trigger}
								type="button"
								aria-label={label()}
								aria-expanded="false"
								aria-disabled={props.table.loading() ? 'true' : undefined}
								{...button(
									{ variant: 'ghost', iconOnly: true },
									s.searchButton,
								)}
								onClick={() => {
									if (props.table.loading()) return
									setOpen(true)
									queueMicrotask(() => field?.focus())
								}}
							/>
						)}
					/>
					<TooltipContent>{label()}</TooltipContent>
				</Tooltip>
			</Show>
			<input
				ref={field}
				type="search"
				placeholder={placeholder()}
				aria-label={label()}
				disabled={props.table.loading()}
				tabindex={view.expanded ? undefined : -1}
				aria-hidden={view.expanded ? undefined : 'true'}
				value={value()}
				onInput={(e) => setValue(e.currentTarget.value)}
				onBlur={() => {
					if (collapsible() && value() === '') setOpen(false)
				}}
				onKeyDown={(e) => {
					if (
						e.key === 'ArrowDown' &&
						!e.altKey &&
						!e.metaKey &&
						!e.ctrlKey &&
						props.table.focusFirstRow()
					) {
						e.preventDefault()
						return
					}
					if (e.key !== 'Escape' || !collapsible()) return
					e.preventDefault()
					e.stopPropagation()
					setValue('')
					setOpen(false)
					queueMicrotask(() => trigger?.focus())
				}}
				{...input({}, s.searchInput, !view.expanded && s.searchFolded)}
			/>
		</span>
	)
}

export type DataTableViewOptionsProps<TData extends RowData> = {
	table: DataTableInstance<TData>
	/** The button's accessible name, tooltip and menu title. @default "Columns" */
	label?: string
}

/** The Columns menu: show and hide the columns that can hide. */
export function DataTableViewOptions<TData extends RowData>(
	props: DataTableViewOptionsProps<TData>,
) {
	const label = () => props.label ?? props.table.labels.columns
	const columns = createMemo(() => {
		props.table.track()
		return props.table.table.getAllLeafColumns().filter(
			// A display column (cell only) lists once it has a name to show.
			(c) =>
				(c.accessorFn !== undefined || !!c.columnDef.meta?.label) &&
				c.getCanHide(),
		)
	})
	const checked = createMemo(() => {
		props.table.track()
		return columns().flatMap((c) => (c.getIsVisible() ? [c.id] : []))
	})
	return (
		<Menu>
			<Tooltip>
				<TooltipTrigger
					render={(tip) => (
						<MenuTrigger
							{...tip}
							render={(trigger) => (
								<button
									{...trigger}
									type="button"
									aria-label={label()}
									disabled={props.table.loading()}
									{...button({ variant: 'ghost', iconOnly: true })}
								>
									<IconSlidersHorizontal size={16} />
								</button>
							)}
						/>
					)}
				/>
				<TooltipContent>{label()}</TooltipContent>
			</Tooltip>
			<MenuContent align="end" sideOffset={6}>
				<For each={columns()}>
					{(column) => (
						<MenuCheckboxItem
							value={column.id}
							label={columnLabel(column)}
							checked={checked().includes(column.id)}
							onCheckedChange={(on) => column.toggleVisibility(on)}
						/>
					)}
				</For>
			</MenuContent>
		</Menu>
	)
}

export type DataTablePaginationProps<TData extends RowData> = {
	table: DataTableInstance<TData>
	/** The rows-per-page choices. An empty array hides the select. @default [10, 20, 50] */
	pageSizes?: number[]
}

/** The row count, rows per page and the page arrows. */
export function DataTablePagination<TData extends RowData>(
	props: DataTablePaginationProps<TData>,
) {
	const view = createMemo(() => {
		props.table.track()
		const t = props.table.table
		const total = t.getFilteredRowModel().rows.length
		const selected = t.getFilteredSelectedRowModel().flatRows.length
		const pageCount = Math.max(1, t.getPageCount())
		const { pageIndex, pageSize } = t.store.state.pagination
		const page = Math.min(pageIndex + 1, pageCount)
		const sizes = (props.pageSizes ?? [10, 20, 50]).length
			? [...new Set([...(props.pageSizes ?? [10, 20, 50]), pageSize])].sort(
					(a, b) => a - b,
				)
			: []
		const l = props.table.labels
		const count =
			selected > 0
				? l.selectedCount(selected, total)
				: pageCount > 1
					? l.pageRowCount(
							Math.max(0, Math.min(pageSize, total - (page - 1) * pageSize)),
							total,
						)
					: l.rowCount(total)
		const known = !props.table.loading()
		return {
			known,
			count,
			page,
			pageCount,
			pageSize,
			sizes,
			canPrev: known && t.getCanPreviousPage(),
			canNext: known && t.getCanNextPage(),
		}
	})
	const arrow = (
		name: string,
		enabled: () => boolean,
		go: () => void,
		Icon: typeof IconArrowLeft,
	) => (
		<Tooltip>
			<TooltipTrigger
				render={(tip) => (
					<button
						{...tip}
						type="button"
						aria-label={name}
						// Not `disabled`: a disabled button can't be focused, so its
						// tooltip would never show (UI SDK Tooltip, Disabled Buttons).
						aria-disabled={enabled() ? undefined : 'true'}
						onClick={() => {
							if (enabled()) go()
						}}
						{...button({ variant: 'ghost', iconOnly: true })}
					>
						<Icon size={16} />
					</button>
				)}
			/>
			<TooltipContent>{name}</TooltipContent>
		</Tooltip>
	)
	return (
		<div {...stylex.props(s.footer)}>
			{/* Unknown rows count nothing: a placeholder, not "0 rows". */}
			<Show
				when={view().known}
				fallback={
					<span
						aria-hidden="true"
						{...stylex.props(s.footerCount, s.footerPlaceholder)}
					>
						<span {...skeleton({}, s.skeletonBar, s.skeletonWidth(100))} />
					</span>
				}
			>
				<span aria-live="polite" {...stylex.props(s.footerCount)}>
					{view().count}
				</span>
			</Show>
			<div {...stylex.props(s.footerGroup)}>
				<Show when={view().sizes.length > 0}>
					<span {...stylex.props(s.footerItem)}>
						{props.table.labels.rowsPerPage}
						<Select
							items={view().sizes.map(String)}
							value={String(view().pageSize)}
							onValueChange={(v) =>
								v && props.table.table.setPageSize(Number(v))
							}
						>
							<SelectTrigger
								variant="borderless"
								aria-label={props.table.labels.rowsPerPage}
							/>
							<SelectContent />
						</Select>
					</span>
				</Show>
				<span {...stylex.props(s.footerItem)}>
					<Show when={view().known}>
						<span>
							{props.table.labels.page(view().page, view().pageCount)}
						</span>
					</Show>
					{arrow(
						props.table.labels.previousPage,
						() => view().canPrev,
						() => props.table.table.previousPage(),
						IconArrowLeft,
					)}
					{arrow(
						props.table.labels.nextPage,
						() => view().canNext,
						() => props.table.table.nextPage(),
						IconArrowRight,
					)}
				</span>
			</div>
		</div>
	)
}

// ── Selection bar ────────────────────────────────────────

export type DataTableSelectionAction = {
	value: string
	label: string
	icon?: IconComponent
	destructive?: boolean
	onSelect: () => void
}

export type DataTableSelectionBarProps<TData extends RowData> = {
	table: DataTableInstance<TData>
	/** The actions menu's rows, or a function of the selected rows. */
	actions?:
		| DataTableSelectionAction[]
		| ((rows: DataTableRow<TData>[]) => DataTableSelectionAction[])
	/** Opens the actions while rows are selected. `null` binds nothing. @default "mod+k" */
	shortcut?: string | null
}

/**
 * The floating bar that acts on the selected rows. Place it right after the
 * DataTable (before the pagination), in the same column: it floats 20px above
 * the table's foot, or the viewport's while the foot is below the fold (CSS
 * `position: sticky`, no measuring). Escape clears the selection.
 */
export function DataTableSelectionBar<TData extends RowData>(
	props: DataTableSelectionBarProps<TData>,
) {
	const selected = createMemo(() => {
		props.table.track()
		// Only rows the search and filters leave: the bar never acts on rows
		// out of sight, and counts what the footer counts.
		return props.table.table.getFilteredSelectedRowModel().flatRows
	})
	const [shown, setShown] = createSignal(0)
	const count = () => {
		const n = selected().length
		// Keeps the last count while the bar fades out.
		if (n > 0 && n !== shown()) queueMicrotask(() => setShown(n))
		return n > 0 ? n : shown()
	}
	const view = {
		get up() {
			return selected().length > 0
		},
	}
	const items = () => {
		const a = props.actions
		return typeof a === 'function' ? a(selected()) : (a ?? [])
	}
	const [menuOpen, setMenuOpen] = createSignal(false)
	const shortcut = () =>
		props.shortcut === undefined ? 'mod+k' : props.shortcut
	useShortcut(
		() => (view.up && items().length > 0 ? shortcut() : null),
		() => setMenuOpen(true),
		{ description: props.table.labels.selectionActions },
	)
	const hint = useShortcutHint(() => shortcut() ?? '')
	const clear = () => {
		setMenuOpen(false)
		props.table.table.resetRowSelection()
	}
	// The dialog sits outside the anchor: a top-layer popup still inherits the
	// anchor's `pointer-events: none`.
	return (
		<>
			<div {...stylex.props(s.barAnchor)}>
				<div
					role="toolbar"
					aria-label={props.table.labels.selectedRows}
					inert={!view.up}
					{...stylex.props(s.bar, !view.up && s.barHidden)}
					onKeyDown={(e) => {
						if (e.key === 'Escape' && !menuOpen()) {
							e.preventDefault()
							clear()
						}
					}}
				>
					<span aria-live="polite" {...stylex.props(s.barCount)}>
						{props.table.labels.selected(count())}
					</span>
					<Show when={items().length > 0}>
						<button
							type="button"
							aria-keyshortcuts={
								shortcut() ? hint.ariaKeyshortcuts() : undefined
							}
							onClick={() => setMenuOpen(true)}
							{...button({
								variant: 'ghost',
								trailingIcon: !!shortcut(),
							})}
						>
							{props.table.labels.actions}
							<Show when={shortcut()}>
								<kbd aria-hidden="true" {...kbd(s.barKbd)}>
									{hint.text()}
								</kbd>
							</Show>
						</button>
					</Show>
					<Tooltip shortcut="Escape">
						<TooltipTrigger
							render={(tip) => (
								<button
									{...tip}
									type="button"
									aria-label={props.table.labels.clearSelection}
									aria-keyshortcuts="Escape"
									onClick={clear}
									{...button({ variant: 'ghost', iconOnly: true })}
								>
									<IconX size={16} />
								</button>
							)}
						/>
						<TooltipContent>{props.table.labels.clearSelection}</TooltipContent>
					</Tooltip>
				</div>
			</div>
			<Show when={items().length > 0}>
				<Dialog open={menuOpen()} onOpenChange={setMenuOpen}>
					<DialogContent closeButton={false} contentStyles={s.dialogBody}>
						<DialogTitle {...stylex.props(s.srOnly)}>
							{props.table.labels.selectionActions}
						</DialogTitle>
						<Command
							styles={s.commandFlat}
							onAction={(value) => {
								items()
									.find((a) => a.value === value)
									?.onSelect()
								setMenuOpen(false)
							}}
						>
							<CommandInput
								aria-label={props.table.labels.searchActions}
								placeholder={props.table.labels.actOn(count())}
							/>
							<CommandEmpty>{props.table.labels.noActionMatches}</CommandEmpty>
							<CommandList>
								<For each={items()}>
									{(action) => (
										<CommandItem
											value={action.value}
											label={action.label}
											icon={action.icon}
											destructive={action.destructive}
										/>
									)}
								</For>
							</CommandList>
						</Command>
					</DialogContent>
				</Dialog>
			</Show>
		</>
	)
}
