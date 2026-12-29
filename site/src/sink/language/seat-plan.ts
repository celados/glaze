// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import { createGridFocus, definePrimitive, type GridCell } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const SEAT_ROWS = 12
export const FIRST_ROW = 10
export const SEAT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
const TAKEN = new Set([
	'0:0',
	'0:1',
	'1:4',
	'1:5',
	'2:2',
	'3:0',
	'3:5',
	'4:3',
	'4:4',
	'5:1',
	'5:2',
	'6:4',
	'7:0',
	'7:3',
	'8:5',
	'9:2',
	'9:3',
	'10:1',
	'10:5',
	'11:0',
	'11:4',
])
export const seatName = (row: number, col: number) =>
	`${row + FIRST_ROW}${SEAT_LETTERS[col]}`
export const seatKind = (col: number) =>
	col === 0 || col === 5
		? 'Window'
		: col === 2 || col === 3
			? 'Aisle'
			: 'Middle'

const seatMap = definePrimitive({
	name: 'lg-seat-map',
	// The tab stop starts on the chosen seat; left null, it would sit on 10A, which is taken.
	state: () => ({
		active: { row: 4, col: 2 } as GridCell | null,
		seat: { row: 4, col: 2 } as GridCell | null,
	}),
	api: (context) => {
		const grid = createGridFocus(context, {
			key: 'active',
			rows: () => SEAT_ROWS,
			cols: () => SEAT_LETTERS.length,
			disabled: (cell) => TAKEN.has(`${cell.row}:${cell.col}`),
		})
		return {
			grid,
			choose(cell: GridCell) {
				if (!TAKEN.has(`${cell.row}:${cell.col}`)) {
					context.store.set({ seat: { row: cell.row, col: cell.col } })
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot<object, { seat: GridCell | null }>({
			state: (state) => ({ seat: state.seat }),
		}),
		cabin: slot({ attrs: () => ({ role: 'grid' }) }),
		seat: slot<{ row: number; col: number }>({
			// Declaring `id` makes it the part's key, so each cell is its own part.
			props: { id: 'string', row: 'number', col: 'number' },
			attrs: (state, { props, api }) => {
				const taken = TAKEN.has(`${props.row}:${props.col}`)
				const mine =
					state.seat?.row === props.row && state.seat?.col === props.col
				return {
					type: 'button',
					role: 'gridcell',
					tabindex: api.grid.tabIndex(state, props),
					'aria-selected': String(mine),
					'aria-disabled': taken ? 'true' : undefined,
					'aria-label': `Seat ${seatName(props.row, props.col)}, ${seatKind(props.col)}${taken ? ', taken' : ''}`,
					'data-taken': taken ? '' : undefined,
					'data-mine': mine ? '' : undefined,
					'data-active': api.grid.isActive(state, props) ? '' : undefined,
				}
			},
			press: ({ api, props }) => api.choose(props),
			on: {
				keydown: (event, { api }) => {
					api.grid.keydown(event)
				},
				pointerdown: (event, { api, props }) => {
					api.grid.focus(props, { reason: 'item-press', event })
				},
			},
			bind: (el, { api, props }) => api.grid.bind(el, props),
		}),
	}),
})

export const {
	Root: SeatRoot,
	Cabin: SeatCabin,
	Seat,
} = createParts(seatMap, { root: 'div', cabin: 'div', seat: 'button' })
