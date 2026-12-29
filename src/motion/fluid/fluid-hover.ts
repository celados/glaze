// The public fluid hover for app-owned lists: the one
// gliding highlight Glaze's own lists draw, on any container whose rows carry
// `data-fluid-hover-index`. The highlight glides to the row under the pointer
// (empty space puts it out; with `nearest`, to the row nearest the pointer and
// a click in a gap goes to the lit row), and DOM focus inside a row lights it,
// so Tab and arrow keys that move focus move the highlight too. Reduced motion
// snaps. Public as `@celados/glaze/motion/fluid-hover`.
//
// Framework-neutral: rows join by attribute (syncRows), so bindings need no
// registration hooks.

import type { FluidAxis } from './fluid-hover-controller'
import type { LayerStyle } from './layer'

import { createFluidHoverController } from './fluid-hover-controller'
import { LIST_ATTR, ownedBy, ROW_ATTR, ROW_SELECTOR, syncRows } from './rows'

export type { FluidAxis }

export type FluidHoverOptions = {
	/** With `nearest`, which dimension picks the nearest row; default `y`. */
	axis?: FluidAxis
	/**
	 * Light the row nearest the pointer wherever it is in the container, instead
	 * of only the row under it. Default `false`: empty space puts the highlight
	 * out and the next row lit fades in fresh.
	 */
	nearest?: boolean
	/**
	 * Route a click in a gap between rows to the lit row (default). With
	 * `nearest` any gap routes, up to `maxDistance` px away; without it only the
	 * seam between the lit row and its neighbour (a few px) does. `false` keeps
	 * gaps inert.
	 */
	gapClick?: boolean | { maxDistance?: number }
	/**
	 * A row that cannot take a click: never lit, and the pointer resting on it
	 * lights nothing. Rows with `disabled`, `data-disabled` or
	 * `aria-disabled="true"` are already disabled.
	 */
	isItemDisabled?: (element: HTMLElement) => boolean
	/**
	 * A row the highlight never travels across (the selected tab): a move from
	 * one side of it to the other fades in on the new row instead of gliding.
	 */
	isItemBarrier?: (element: HTMLElement) => boolean
	/**
	 * The highlight element's look, `{ class, style }` (`fluidHoverHighlight()`):
	 * both land on it, so a dynamic StyleX style keeps its variables.
	 */
	highlight: LayerStyle
	/** The lit row's index (hover or focus), or null. */
	onActiveChange?: (index: number | null) => void
	/**
	 * Rows by selector (`'[role=option]'`), for a list whose rows another layer
	 * renders: every match under the container is numbered in document order
	 * (`data-fluid-hover-index`), and renumbered as rows come, go, hide or show; rows of a
	 * list nested inside (a submenu in its parent popup) are left to that list.
	 * Omitted,
	 * rows carry the index themselves (`fluidHoverItem(index)`).
	 */
	rows?: string
	/**
	 * A row attribute that lights the row while present: the behavior layer's
	 * own highlight (`'data-highlighted'`, a keyboard or virtual-focus row), so
	 * the keyboard and the pointer move one highlight. Watched, through rows
	 * that come, go or are renumbered; when the pointer leaves, the highlight
	 * returns to the row that still carries it.
	 */
	follow?: string
}

const SURFACE = '[data-slot="fluid-hover-surface"]'
const HIGHLIGHT = '[data-slot="fluid-hover-highlight"]'

const markedDisabled = (row: HTMLElement) =>
	row.hasAttribute('disabled') ||
	row.hasAttribute('data-disabled') ||
	row.getAttribute('aria-disabled') === 'true'

/**
 * One highlight gliding over a list's rows.
 *
 * Requires: `container` is positioned (`fluidHoverList()`) and is the rows'
 * offset parent; each row is a descendant with `data-fluid-hover-index={n}`
 * (`fluidHoverItem(n)`), watched so rows may come and go. The pointer is read
 * on the closest `data-slot="fluid-hover-surface"` element around (or on) the
 * container, else on the container itself: give a padded wrapper that slot so
 * its padding counts. Writes: one absolutely positioned highlight element
 * (wearing `highlight`) inserted into `container`, and
 * `data-fluid-hover-active` on the lit row. Options are read at attach. Returns
 * the cleanup.
 */
export function attachFluidHover(
	container: HTMLElement,
	options: FluidHoverOptions,
) {
	const surface = container.closest<HTMLElement>(SURFACE) ?? container
	// The pointer leaving puts the highlight back on the followed row, if one
	// still carries the attribute (a command menu keeps the row its field
	// points at), else out.
	let litIndex: (() => number | null) | null = null
	const hover = createFluidHoverController(container, surface, {
		axis: options.axis ?? 'y',
		nearest: options.nearest,
		gapClick: options.gapClick ?? true,
		isItemDisabled: (row) =>
			markedDisabled(row) || (options.isItemDisabled?.(row) ?? false),
		isItemBarrier: options.isItemBarrier,
		highlight: options.highlight,
		onActiveChange: options.onActiveChange,
		leaveActive: () => litIndex?.() ?? null,
	})
	const releaseIndex = options.rows ? numberRows(container, options.rows) : null
	const releaseRows = syncRows(container, hover)
	const follow = options.follow
		? followAttribute(container, options.follow, hover.setActive)
		: null
	litIndex = follow?.litIndex ?? null

	const onFocusIn = (event: FocusEvent) => {
		const row = (event.target as Element | null)?.closest<HTMLElement>(
			ROW_SELECTOR,
		)
		if (!row || !container.contains(row) || !ownedBy(row, container)) return
		hover.setActive(Number(row.getAttribute(ROW_ATTR)))
	}
	const onFocusOut = (event: FocusEvent) => {
		if (container.contains(event.relatedTarget as Node | null)) return
		// A pointer over the list owns the highlight: a click on a gap (focus
		// leaving the tab it just selected) must still reach the lit row.
		if (hover.pointerInside) return
		hover.setActive(null)
	}
	container.addEventListener('focusin', onFocusIn)
	container.addEventListener('focusout', onFocusOut)

	return () => {
		container.removeEventListener('focusin', onFocusIn)
		container.removeEventListener('focusout', onFocusOut)
		follow?.release()
		releaseRows()
		releaseIndex?.()
		hover.destroy()
	}
}

/**
 * Numbers the rows matching `selector` in document order, kept in sync. A
 * `hidden` row (a filtered list that keeps its rows) is not a row: it loses its
 * number, and the rows after it move up.
 */
function numberRows(container: HTMLElement, selector: string) {
	container.setAttribute(LIST_ATTR, '')
	const number = () => {
		let index = 0
		for (const row of container.querySelectorAll<HTMLElement>(selector)) {
			if (!ownedBy(row, container)) continue
			if (row.hidden) {
				if (row.hasAttribute(ROW_ATTR)) row.removeAttribute(ROW_ATTR)
				continue
			}
			const value = String(index++)
			if (row.getAttribute(ROW_ATTR) !== value)
				row.setAttribute(ROW_ATTR, value)
		}
	}
	const observer = new MutationObserver(number)
	observer.observe(container, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['hidden'],
	})
	number()
	return () => {
		observer.disconnect()
		container.removeAttribute(LIST_ATTR)
	}
}

/** This list's own row carrying `attribute`, if any. */
const litRow = (container: HTMLElement, attribute: string) =>
	[
		...container.querySelectorAll<HTMLElement>(`${ROW_SELECTOR}[${attribute}]`),
	].find((row) => ownedBy(row, container)) ?? null

/**
 * Lights the row carrying `attribute` (the behavior layer's highlight) and puts
 * the highlight out when no row carries it any more. Rows that come, go or are
 * renumbered (a filtered list) re-read it, so the highlight stays on the row
 * that carries the attribute. Returns the lit row's index (where the highlight
 * lands when the pointer leaves) and the cleanup.
 */
function followAttribute(
	container: HTMLElement,
	attribute: string,
	setActive: (index: number | null) => void,
) {
	const litIndex = () => {
		const row = litRow(container, attribute)
		return row ? Number(row.getAttribute(ROW_ATTR)) : null
	}
	const sync = () => setActive(litIndex())
	// The highlight's own element coming and going is not a row change.
	const ownNode = (node: Node) =>
		node instanceof Element && node.matches(HIGHLIGHT)
	const relevant = (record: MutationRecord) =>
		record.type === 'childList'
			? ![...record.addedNodes, ...record.removedNodes].every(ownNode)
			: record.attributeName === ROW_ATTR ||
				(record.target as Element).matches(ROW_SELECTOR)
	const observer = new MutationObserver((records) => {
		if (records.some(relevant)) sync()
	})
	observer.observe(container, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: [attribute, ROW_ATTR],
	})
	// A row lit before the attach (a list that opens with its row highlighted).
	sync()
	return { litIndex, release: () => observer.disconnect() }
}
