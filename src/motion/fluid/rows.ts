// Rows join a fluid list by attribute (`data-fluid-hover-index`), so bindings
// need no registration hooks: a MutationObserver keeps the controller's item
// set equal to the DOM (the dropdown's `scan`, shared by the list components).

import type { FluidHoverController } from './fluid-hover-controller'

export const ROW_ATTR = 'data-fluid-hover-index'
export const ROW_SELECTOR = `[${ROW_ATTR}]`
/**
 * Marks a list whose rows are numbered for it (`attachFluidHover`'s `rows`): a
 * list nested inside it (a submenu inside its parent menu) owns its own rows.
 */
export const LIST_ATTR = 'data-fluid-hover-list'

/** Whether `row` belongs to `list`, not to a marked list nested inside it. */
export const ownedBy = (row: Element, list: Element) => {
	const owner = row.parentElement?.closest(`[${LIST_ATTR}]`)
	return !owner || owner === list || !list.contains(owner)
}

/**
 * Registers every row under `list` with `hover` and keeps it in sync. `attr`
 * names the index attribute when a list nests another fluid list (the
 * calendar's days hold the chevrons' own).
 */
export function syncRows(
	list: HTMLElement,
	hover: FluidHoverController,
	attr: string = ROW_ATTR,
) {
	const selector = `[${attr}]`
	const registered = new Map<
		HTMLElement,
		{ index: number; release: () => void }
	>()
	const scan = () => {
		const rows = new Set(
			[...list.querySelectorAll<HTMLElement>(selector)].filter((row) =>
				ownedBy(row, list),
			),
		)
		for (const [row, entry] of registered)
			if (!rows.has(row) || entry.index !== Number(row.getAttribute(attr))) {
				entry.release()
				registered.delete(row)
			}
		for (const row of rows)
			if (!registered.has(row)) {
				const index = Number(row.getAttribute(attr))
				registered.set(row, { index, release: hover.register(index, row) })
			}
	}
	const observer = new MutationObserver(scan)
	observer.observe(list, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: [attr],
	})
	scan()
	return () => {
		observer.disconnect()
		registered.forEach((entry) => entry.release())
		registered.clear()
	}
}
