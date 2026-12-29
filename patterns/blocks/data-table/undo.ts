// Rows with undo and redo: each change is a step holding the rows before and
// after it (arrays are immutable, so a step is two references). The history
// lives in plain variables, read back at once; Solid sees it through one
// version signal, so `undoTo` can take several steps in one call.

import { createSignal } from 'solid-js'

/** Typing in one cell within this many ms is one step. */
const MERGE_MS = 1000

type Step<T> = {
	label: string
	before: readonly T[]
	after: readonly T[]
	/** An edit's row and fields: the next edit of the same ones may merge. */
	key?: string
	at: number
}

export type CreateUndoableRowsOptions<T> = {
	getId: (row: T) => string
	/** How many steps to keep. @default 100 */
	limit?: number
}

export type UndoableRows<T> = {
	/** The rows. Pass to `createDataTable`'s `data`. */
	rows: () => readonly T[]
	/** Merges `change` into a row. Typing in one cell within 1s is one step. */
	edit: (id: string, change: Partial<T>, label?: string) => void
	/** Deletes rows as one step, labelled "Deleted 3 rows" by default. */
	remove: (ids: readonly string[], label?: string) => void
	/** Adds rows at `index` (the end by default) as one step. */
	insert: (items: readonly T[], index?: number, label?: string) => void
	/** Any change as one step: `change(rows)` returns the new rows. */
	apply: (label: string, change: (rows: readonly T[]) => readonly T[]) => void
	undo: () => void
	redo: () => void
	canUndo: () => boolean
	canRedo: () => boolean
	/** Read before a change; `undoTo(it)` goes back to before that change. */
	stepCount: () => number
	undoTo: (count: number) => void
	/** The label of the step undo would take back. */
	lastStep: () => string | undefined
	/** Starts over from `rows`, with no history. */
	reset: (rows: readonly T[]) => void
}

/** Same rows in the same order, each the same or with the same fields. */
const sameRows = <T>(a: readonly T[], b: readonly T[]) =>
	a.length === b.length && a.every((row, i) => sameRow(row, b[i]))

function sameRow(a: unknown, b: unknown) {
	if (a === b) return true
	if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
	const ka = Object.keys(a)
	return (
		ka.length === Object.keys(b).length &&
		ka.every((k) =>
			Object.is(
				(a as Record<string, unknown>)[k],
				(b as Record<string, unknown>)[k],
			),
		)
	)
}

const rowsLabel = (verb: string, n: number) =>
	`${verb} ${n} ${n === 1 ? 'row' : 'rows'}`

/** Rows you change through it, each change a step that undo takes back. */
export function createUndoableRows<T>(
	initial: readonly T[],
	options: CreateUndoableRowsOptions<T>,
): UndoableRows<T> {
	let current = initial
	let past: Step<T>[] = []
	let future: Step<T>[] = []
	const [version, setVersion] = createSignal(0, { equals: false })
	const bump = () => setVersion((v) => v + 1)
	const read = <V>(fn: () => V) => {
		version()
		return fn()
	}

	const commit = (label: string, next: readonly T[], key?: string) => {
		if (next === current) return
		const now = Date.now()
		const last = past[past.length - 1]
		if (key && last?.key === key && now - last.at < MERGE_MS) {
			// A merge that lands back where the step began (a box toggled twice)
			// leaves no step.
			past = sameRows(last.before, next)
				? past.slice(0, -1)
				: [...past.slice(0, -1), { ...last, after: next, at: now }]
		} else {
			past = [...past, { label, before: current, after: next, key, at: now }]
			const limit = options.limit ?? 100
			if (past.length > limit) past = past.slice(past.length - limit)
		}
		future = []
		current = next
		bump()
	}

	const undo = () => {
		const step = past[past.length - 1]
		if (!step) return
		past = past.slice(0, -1)
		future = [...future, step]
		current = step.before
		bump()
	}
	const redo = () => {
		const step = future[future.length - 1]
		if (!step) return
		future = future.slice(0, -1)
		past = [...past, { ...step, key: undefined }]
		current = step.after
		bump()
	}

	return {
		rows: () => read(() => current),
		edit(id, change, label) {
			// A missing row or a change that changes nothing is no step.
			const target = current.find((row) => options.getId(row) === id)
			if (
				!target ||
				Object.entries(change).every(([k, v]) =>
					Object.is((target as Record<string, unknown>)[k], v),
				)
			)
				return
			const next = current.map((row) =>
				row === target ? { ...row, ...change } : row,
			)
			const fields = Object.keys(change).sort().join(',')
			commit(label ?? 'Edit', next, `${id}:${fields}`)
		},
		remove(ids, label) {
			const gone = new Set(ids)
			const next = current.filter((row) => !gone.has(options.getId(row)))
			if (next.length === current.length) return
			commit(label ?? rowsLabel('Deleted', current.length - next.length), next)
		},
		insert(items, index, label) {
			if (items.length === 0) return
			const at = index ?? current.length
			const next = [...current.slice(0, at), ...items, ...current.slice(at)]
			commit(label ?? rowsLabel('Added', items.length), next)
		},
		apply(label, change) {
			commit(label, change(current))
		},
		undo,
		redo,
		canUndo: () => read(() => past.length > 0),
		canRedo: () => read(() => future.length > 0),
		stepCount: () => read(() => past.length),
		undoTo(count) {
			while (past.length > Math.max(0, count)) undo()
		},
		lastStep: () => read(() => past[past.length - 1]?.label),
		reset(rows) {
			current = rows
			past = []
			future = []
			bump()
		},
	}
}
