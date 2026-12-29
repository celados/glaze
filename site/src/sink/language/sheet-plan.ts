// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	cellsToText,
	createCellRange,
	createGridFocus,
	definePrimitive,
	textToCells,
	type CellRange,
	type GridCell,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const SHEET_COLS = ['A', 'B', 'C', 'D']
export const SHEET_START = [
	['Stop', 'Nights', 'Hotel €', 'Meals €'],
	['Porto', '3', '276', '144'],
	['Bologna', '2', '236', '122'],
	['Ljubljana', '2', '172', '78'],
	['Split', '4', '416', '220'],
]

type SheetState = {
	active: GridCell | null
	range: CellRange | null
	cells: string[][]
	note: string
}

function sheetBounds(state: SheetState) {
	const { range, active } = state
	if (range) {
		return {
			top: Math.min(range.anchor.row, range.end.row),
			bottom: Math.max(range.anchor.row, range.end.row),
			left: Math.min(range.anchor.col, range.end.col),
			right: Math.max(range.anchor.col, range.end.col),
		}
	}
	return active
		? {
				top: active.row,
				bottom: active.row,
				left: active.col,
				right: active.col,
			}
		: null
}

const sheet = definePrimitive({
	name: 'lg-sheet',
	state: (): SheetState => ({
		active: null,
		range: { anchor: { row: 1, col: 2 }, end: { row: 3, col: 3 } },
		cells: SHEET_START.map((row) => [...row]),
		note: '',
	}),
	api: (context) => {
		const rows = () => context.store.get().cells.length
		const cols = () => SHEET_COLS.length
		const grid = createGridFocus(context, { key: 'active', rows, cols })
		const range = createCellRange(context, { key: 'range', grid, rows, cols })
		return {
			grid,
			range,
			copy(event: ClipboardEvent) {
				const state = context.store.get()
				const text = range.text(state, ({ row, col }) => state.cells[row][col])
				if (!text) {
					return
				}
				event.preventDefault()
				event.clipboardData?.setData('text/plain', text)
				context.store.set({ note: `Copied ${text.split('\n').length} rows` })
			},
			paste(event: ClipboardEvent) {
				const rowsIn = textToCells(
					event.clipboardData?.getData('text/plain') ?? '',
				)
				const state = context.store.get()
				const bounds = range.bounds(state)
				if (!rowsIn.length || !bounds) {
					return
				}
				event.preventDefault()
				const cells = state.cells.map((row) => [...row])
				let bottom = bounds.top
				let right = bounds.left
				rowsIn.forEach((row, i) =>
					row.forEach((value, j) => {
						const r = bounds.top + i
						const c = bounds.left + j
						if (r >= cells.length || c >= SHEET_COLS.length) {
							return
						}
						cells[r][c] = value
						bottom = Math.max(bottom, r)
						right = Math.max(right, c)
					}),
				)
				context.store.set({ cells, note: 'Pasted into the sheet' })
				range.select({
					anchor: { row: bounds.top, col: bounds.left },
					end: { row: bottom, col: right },
				})
			},
			copySheet() {
				const text = cellsToText(context.store.get().cells)
				navigator.clipboard?.writeText(text).catch(() => undefined)
				context.store.set({ note: `Sheet copied, ${text.length} characters` })
			},
			reset() {
				context.store.set({
					cells: SHEET_START.map((row) => [...row]),
					note: '',
				})
			},
		}
	},
	slots: (slot) => ({
		root: slot<
			object,
			{ label: string; sum: number; count: number; note: string }
		>({
			state: (state) => {
				const b = sheetBounds(state)
				if (!b) {
					return { label: '–', sum: 0, count: 0, note: state.note }
				}
				let sum = 0
				let count = 0
				for (let r = b.top; r <= b.bottom; r++) {
					for (let c = b.left; c <= b.right; c++) {
						const value = Number(state.cells[r][c])
						if (r > 0 && state.cells[r][c] !== '' && Number.isFinite(value)) {
							sum += value
							count++
						}
					}
				}
				const from = `${SHEET_COLS[b.left]}${b.top + 1}`
				const to = `${SHEET_COLS[b.right]}${b.bottom + 1}`
				return {
					label: from === to ? from : `${from}:${to}`,
					sum,
					count,
					note: state.note,
				}
			},
		}),
		board: slot({
			attrs: () => ({ role: 'grid' }),
			on: {
				copy: (event, { api }) => api.copy(event),
				paste: (event, { api }) => api.paste(event),
			},
		}),
		cell: slot<{ row: number; col: number }, { text: string }>({
			// Declaring `id` makes it the part's key, so each cell is its own part.
			props: { id: 'string', row: 'number', col: 'number' },
			state: (state, { props }) => ({
				text: state.cells[props.row]?.[props.col] ?? '',
			}),
			attrs: (state, { props, api }) => {
				const text = state.cells[props.row]?.[props.col] ?? ''
				return {
					role: 'gridcell',
					tabindex: api.grid.tabIndex(state, props),
					...api.range.cellAttrs(state, props),
					'data-head': props.row === 0 ? '' : undefined,
					'data-number': props.row > 0 && /^-?\d/.test(text) ? '' : undefined,
					'data-active': api.grid.isActive(state, props) ? '' : undefined,
				}
			},
			on: {
				keydown: (event, { api }) => {
					api.range.keydown(event)
				},
				pointerdown: (event, { api, props }) =>
					api.range.pointerdown(event, props),
			},
			bind: (el, { api, props }) => api.range.bind(el, props),
		}),
		copy: slot({
			attrs: () => ({ type: 'button' }),
			press: ({ api }) => api.copySheet(),
		}),
		reset: slot({
			attrs: () => ({ type: 'button' }),
			press: ({ api }) => api.reset(),
		}),
	}),
})

export const {
	Root: SheetRoot,
	Board: SheetBoard,
	Cell: SheetCell,
	Copy: SheetCopy,
	Reset: SheetReset,
} = createParts(sheet, {
	root: 'div',
	board: 'div',
	cell: 'div',
	copy: 'button',
	reset: 'button',
})
