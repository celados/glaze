// Card group (FF registry/default/card.tsx): a grid of cards sharing one fluid
// hover scope. Every card joins it, but only an enabled clickable one
// (`data-interactive`) is a target: a highlight on an informational or disabled
// card would promise a click that has nowhere to land, and the pointer resting
// on one lights nothing. The card under the pointer lights, in a column or a
// grid alike; the gaps between cards light nothing, so a click there lands
// nowhere. The binding renders the cards with
// `data-fluid-hover-index` and reads the active index. Public as
// `@celados/glaze/motion/card-group`.

import type { LayerStyle } from './layer'

import { createFluidHoverController } from './fluid-hover-controller'
import { syncRows } from './rows'

export type CardGroupOptions = {
	/**
	 * Radius, fill and z-index of the highlight, `{ class, style }`
	 * (`cardGroup().highlight()`).
	 */
	highlight: LayerStyle
	/** The lit card's index, or null. Called with null on cleanup. */
	onActiveChange?: (index: number | null) => void
}

/**
 * The card group's fluid hover.
 *
 * Requires: the cards are descendants of `container` carrying
 * `data-fluid-hover-index={n}` (their order in the group), and an enabled
 * clickable card carries `data-interactive`; only those light. The container is
 * the highlight's offset parent (positioned). Writes: one absolutely positioned
 * highlight element inserted into `container`, `data-fluid-hover-active` on the
 * lit card. Options are read at attach: re-attach to change them. Returns the
 * cleanup.
 */
export function attachCardGroup(
	container: HTMLElement,
	options: CardGroupOptions,
) {
	const hover = createFluidHoverController(container, container, {
		isItemDisabled: (card) => !card.hasAttribute('data-interactive'),
		highlight: options.highlight,
		onActiveChange: options.onActiveChange,
	})
	const release = syncRows(container, hover)
	return () => {
		release()
		hover.destroy()
		options.onActiveChange?.(null)
	}
}
