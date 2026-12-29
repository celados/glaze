// Fluid lists of toggle rows (FF registry/radix/checkbox-group.tsx and
// radio-group.tsx). One group paints everything that spans rows: the selected
// backgrounds (contiguous checked rows merge into one block; a radio group has
// one block that springs between rows), the fluid hover highlight and one
// focus ring that springs between rows. The binding renders the rows with
// `data-fluid-hover-index` and reports selection; this owns the layers, the
// pointer/focus bookkeeping and (for checkboxes) the arrow-key row navigation.
//
//   [root]                            offset parent, pointer surface
//     [data-fluid-hover-index="n"]    rows; the focusable element is inside

import { animate, type AnimationPlaybackControls } from 'motion'

import type { LayerStyle } from './layer'

import { shape } from '../../styles/tokens.stylex'
import {
	createFluidHoverController,
	type ItemRect,
} from './fluid-hover-controller'
import { createRingLayer } from './ring'
import { ROW_SELECTOR, syncRows } from './rows'
import {
	createCheckedBackground,
	createMergeSplit,
	createRunTracker,
	createSelectionLayer,
} from './selection'
import { resolvePx, resolveSpring } from './springs'

export type FluidGroupSelection =
	| { mode: 'single'; index: number | null }
	| { mode: 'multiple'; indices: readonly number[] }

export type FluidGroupOptions = {
	/**
	 * The hover highlight's look, `{ class, style }`
	 * (`checkboxStyle().groupHighlight()`).
	 */
	highlight: LayerStyle
	/** The selected backgrounds' look (`checkboxStyle().groupSelected()`). */
	selected: LayerStyle
	/** The keyboard focus ring's look (`checkboxStyle().groupRing()`). */
	ring: LayerStyle
	/** Which selection model paints the backgrounds. */
	selection: 'single' | 'multiple'
	/**
	 * Arrow/Home/End move focus between rows (checkboxes: focus only). Off for
	 * radios, whose behavior layer owns arrow selection.
	 */
	keyboard?: 'focus' | 'select-ends' | false
	onActiveChange?: (index: number | null) => void
	/**
	 * Which shape role rounds the selected backgrounds. Default: `bg` for one
	 * selected row, `merged` for a checkbox group. A list that merges runs but
	 * rounds like a single row (AskUserQuestions) asks for `bg`.
	 */
	radius?: 'bg' | 'merged'
	/** The row the keyboard ring sits on changed (`null`: no keyboard focus). */
	onFocusChange?: (index: number | null) => void
	/** A focused row that draws no ring (a row that is a text field). */
	noRing?: (index: number) => boolean
	/** The field hint layer's look (see `setHint`). */
	hint?: LayerStyle
}

// True only while a row's mousedown moves focus onto the row. Chrome reports a
// focus() call from script as :focus-visible, so without it every click would
// draw the keyboard focus ring. focus() fires its events synchronously, so the
// flag never outlives that one call.
let pointerFocusRedirect = false

const rowOf = (target: EventTarget | null) =>
	(target as Element | null)?.closest<HTMLElement>(ROW_SELECTOR) ?? null

/** The element inside a row that takes focus (the row itself, or its input). */
function focusTarget(row: HTMLElement) {
	return row.matches('[tabindex]')
		? row
		: (row.querySelector<HTMLElement>('input, [tabindex]') ?? row)
}

const disabled = (element: Element) =>
	element.hasAttribute('data-disabled') ||
	element.getAttribute('aria-disabled') === 'true' ||
	element.matches(':disabled')

/** Whether arrow keys may land on a row: neither it nor its control is disabled. */
const focusable = (row: HTMLElement) =>
	!disabled(row) && !disabled(focusTarget(row))

/**
 * A toggle-row group's shared layers: the selected backgrounds, the fluid hover
 * highlight and one focus ring that springs between rows.
 *
 * Requires: `root` is the rows' offset parent (positioned) and pointer surface;
 * each row is a descendant with `data-fluid-hover-index={n}`, its focusable
 * element the row itself (`[tabindex]`) or an `input` / `[tabindex]` inside it.
 * A row with `data-disabled` or `aria-disabled="true"` (or whose control is
 * `:disabled`) never lights, and arrow keys pass over it. Writes: absolutely
 * positioned layers inserted into `root` (`data-fluid-layer`, wearing
 * `highlight`, `selected`, `ring`, `hint`) and `data-fluid-hover-active` on the
 * lit row. Arrow keys leave alone a `keydown` whose default is prevented.
 * Returns the cleanup, a function; the controls hang on it (`setSelection`,
 * `setActive`, `setHint`, `pointAt`, `active`, `focused`).
 */
export function attachFluidGroup(
	root: HTMLElement,
	options: FluidGroupOptions,
) {
	let focused: number | null = null
	let selectionState: FluidGroupSelection = {
		mode: options.selection,
		...(options.selection === 'single' ? { index: null } : { indices: [] }),
	} as FluidGroupSelection

	const radius = () =>
		resolvePx(
			root,
			(options.radius ??
				(options.selection === 'multiple' ? 'merged' : 'bg')) === 'merged'
				? shape.merged
				: shape.bg,
			8,
		)
	const checked = createCheckedBackground(root, options.selected)
	const layer = createSelectionLayer(root, options.selected)
	const runsOf = createRunTracker()
	const mergeSplit = createMergeSplit(radius, (blocks) => layer.render(blocks))
	const ring = createRingLayer(root, options.ring)
	const hintLayer = options.hint
		? createRingLayer(root, options.hint, { outset: 0, fadeIn: true })
		: null
	let hinted: number | null = null

	const updateSingle = () => {
		if (selectionState.mode !== 'single') return
		const rect =
			selectionState.index !== null
				? (hover.rects[selectionState.index] ?? null)
				: null
		checked.update(rect, radius())
	}
	const updateRing = () => {
		ring.update(
			focused === null || options.noRing?.(focused)
				? null
				: (hover.rects[focused] ?? null),
		)
		options.onFocusChange?.(focused)
	}
	const updateHint = () =>
		hintLayer?.update(hinted === null ? null : (hover.rects[hinted] ?? null), {
			snap: false,
		})

	const hover = createFluidHoverController(root, root, {
		axis: 'y',
		isItemDisabled: (row) =>
			row.hasAttribute('data-disabled') ||
			row.getAttribute('aria-disabled') === 'true',
		highlight: options.highlight,
		onActiveChange: options.onActiveChange,
		onRectsChange: (rects: readonly ItemRect[]) => {
			updateSingle()
			if (selectionState.mode === 'multiple')
				layer.render(mergeSplit.measure(rects))
			updateRing()
			updateHint()
		},
	})
	const releaseRows = syncRows(root, hover)

	const onFocusIn = (event: FocusEvent) => {
		const row = rowOf(event.target)
		if (!row) return
		const index = Number(row.getAttribute('data-fluid-hover-index'))
		hover.setActive(index)
		// A row focused by its own mousedown gets no ring, even though the
		// browser reports that focus as :focus-visible.
		focused =
			!pointerFocusRedirect &&
			(event.target as HTMLElement).matches(':focus-visible')
				? index
				: null
		updateRing()
	}
	const onFocusOut = (event: FocusEvent) => {
		// Focus moving between rows stays inside the group.
		if (root.contains(event.relatedTarget as Node | null)) return
		focused = null
		updateRing()
		hover.setActive(null)
	}
	const onMouseDown = (event: MouseEvent) => {
		const row = rowOf(event.target)
		if (!row) return
		// Pin focus to the row on press (native focus would land on a hidden
		// control and strand arrow navigation). Genuinely interactive children
		// keep their own focus.
		const interactive = (event.target as HTMLElement).closest(
			'button:not([tabindex="-1"]), a[href], select, textarea, [tabindex]:not([tabindex="-1"])',
		)
		if (interactive && interactive !== row) return
		event.preventDefault()
		pointerFocusRedirect = true
		try {
			focusTarget(row).focus()
		} finally {
			pointerFocusRedirect = false
		}
	}
	const onKeyDown = (event: KeyboardEvent) => {
		// An app handler (or the behavior layer) that took the key wins.
		if (!options.keyboard || event.defaultPrevented) return
		const rows = Array.from(root.querySelectorAll<HTMLElement>(ROW_SELECTOR))
		const current = rows.indexOf(rowOf(event.target)!)
		if (current === -1) return
		// The next row from `from` in `step` direction that can take focus,
		// wrapping; a disabled row is passed over, never a dead end.
		const reachable = (from: number, step: 1 | -1) => {
			for (let i = 1; i <= rows.length; i++) {
				const to =
					(((from + step * i) % rows.length) + rows.length) % rows.length
				if (focusable(rows[to]!)) return to
			}
			return null
		}
		const move = (to: number | null, select: boolean) => {
			if (to === null || to === current) return
			event.preventDefault()
			const input = focusTarget(rows[to]!)
			input.focus()
			if (select) input.click()
		}
		const first = () => (focusable(rows[0]!) ? 0 : reachable(0, 1))
		const last = () =>
			focusable(rows.at(-1)!) ? rows.length - 1 : reachable(rows.length - 1, -1)
		if (options.keyboard === 'focus') {
			if (event.key === 'ArrowDown') move(reachable(current, 1), false)
			else if (event.key === 'ArrowUp') move(reachable(current, -1), false)
			else if (event.key === 'Home') move(first(), false)
			else if (event.key === 'End') move(last(), false)
		} else if (event.key === 'Home') move(first(), true)
		else if (event.key === 'End') move(last(), true)
	}
	root.addEventListener('focusin', onFocusIn)
	root.addEventListener('focusout', onFocusOut)
	root.addEventListener('mousedown', onMouseDown)
	root.addEventListener('keydown', onKeyDown)

	const cleanup = () => {
		hintLayer?.destroy()
		root.removeEventListener('focusin', onFocusIn)
		root.removeEventListener('focusout', onFocusOut)
		root.removeEventListener('mousedown', onMouseDown)
		root.removeEventListener('keydown', onKeyDown)
		releaseRows()
		hover.destroy()
		checked.destroy()
		layer.destroy()
		mergeSplit.destroy()
		ring.destroy()
	}
	const controls = {
		setSelection(next: FluidGroupSelection) {
			selectionState = next
			if (next.mode === 'multiple') {
				const renders = mergeSplit.select(runsOf(next.indices), hover.rects)
				renders.forEach((blocks) => layer.render(blocks))
			} else updateSingle()
		},
		/** Keyboard/focus-driven highlight (the hover row follows focus). */
		setActive: (index: number | null) => hover.setActive(index),
		get active() {
			return hover.active
		},
		pointAt: (point: { x: number; y: number }) => hover.pointAt(point),
		/** The row focused from the keyboard (or a text field), if any. */
		get focused() {
			return focused
		},
		/**
		 * A quiet field-shaped fill (card color and an inset hairline) behind one
		 * row, which fades in, follows the row's rect and fades out.
		 */
		setHint(index: number | null) {
			hinted = index
			updateHint()
		},
	}
	// The cleanup is the return value; the controls hang on it (getters kept).
	return Object.defineProperties(
		cleanup,
		Object.getOwnPropertyDescriptors(controls),
	) as typeof cleanup & typeof controls
}

export type FluidGroup = ReturnType<typeof attachFluidGroup>

/**
 * The radio dot (FF radio-group.tsx): pops in on the `fast` spring from scale
 * 0.3 / opacity 0, shrinks back out over 0.04s, then leaves layout. The first
 * paint of an already-selected row shows the dot as it is.
 *
 * Requires: `wrap` carries `data-checked` while checked, a boolean attribute
 * read by presence as UI SDK writes it (`data-checked=""`; any value counts),
 * absent otherwise; it is watched, so the binding only toggles the attribute.
 * Writes: `wrap`'s `display`, `opacity` and `transform`. Returns the cleanup.
 */
export function attachFluidDot(wrap: HTMLElement) {
	let controls: AnimationPlaybackControls | undefined
	const checked = () => wrap.hasAttribute('data-checked')
	let shown = checked()
	wrap.style.display = shown ? '' : 'none'
	const sync = () => {
		const next = checked()
		if (next === shown) return
		shown = next
		const resurrected = controls !== undefined && wrap.style.display !== 'none'
		controls?.stop()
		if (next) {
			wrap.style.display = ''
			controls = animate(
				wrap,
				resurrected
					? { opacity: 1, scale: 1 }
					: { opacity: [0, 1], scale: [0.3, 1] },
				resolveSpring(wrap, 'fast'),
			)
		} else {
			const exit = animate(wrap, { opacity: 0, scale: 0.3 }, { duration: 0.04 })
			controls = exit
			void exit.finished.then(() => {
				if (controls === exit) {
					wrap.style.display = 'none'
					controls = undefined
				}
			})
		}
	}
	const observer = new MutationObserver(sync)
	observer.observe(wrap, {
		attributes: true,
		attributeFilter: ['data-checked'],
	})
	return () => {
		observer.disconnect()
		controls?.stop()
	}
}
