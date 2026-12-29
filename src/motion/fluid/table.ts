// Fluid Functionalism Table (registry/default/table.tsx): one fluid hover
// highlight drawn behind the whole table. The binding renders body rows with
// `data-fluid-hover-index`; header rows leave it out, so they never light up.
// The highlight sits in the positioned wrapper around the table (a div cannot
// live inside <table>) and rows ride above it. Public as
// `@celados/glaze/motion/table`.

import type { LayerStyle } from './layer'

import { createFluidHoverController } from './fluid-hover-controller'
import { syncRows } from './rows'

export type FluidTableOptions = {
	/** The highlight's look, `{ class, style }` (`table().highlight()`). */
	highlight: LayerStyle
	/** The lit row's index, or null. */
	onActiveChange?: (index: number | null) => void
}

/**
 * The table's fluid hover.
 *
 * Requires: `wrapper` is the positioned box around the `<table>`
 * (`table().wrapper()`); body rows carry `data-fluid-hover-index={n}`, header
 * rows leave it out and never light. Writes: one absolutely positioned
 * highlight element inserted into `wrapper`, `data-fluid-hover-active` on the
 * lit row. Options are read at attach. Returns the cleanup.
 */
export function attachFluidTable(
	wrapper: HTMLElement,
	options: FluidTableOptions,
) {
	const hover = createFluidHoverController(wrapper, wrapper, {
		axis: 'y',
		followScroll: true,
		highlight: options.highlight,
		onActiveChange: options.onActiveChange,
	})
	const releaseRows = syncRows(wrapper, hover)
	return () => {
		releaseRows()
		hover.destroy()
	}
}
