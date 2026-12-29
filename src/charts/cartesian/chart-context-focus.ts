// Imperative focus helper for chart kit overlays: drives TanStack Charts' native focus
// controller to a row's host-relative pixel coordinates (or clears focus for `null`).
import type { AnyInteraction } from '../erased-types'

/** Host-relative pixel (scene coordinates) of data row `index`, or `null` when the row has no position. */
type RowPixel = (
	index: number,
) => { readonly x: number; readonly y: number } | null

/** Returns a setter that focuses data row `index` through the native interaction controller (`null` clears). */
export function createFocusRow(
	host: () => HTMLElement | undefined,
	interaction: () => AnyInteraction | null | undefined,
	pixelOf: RowPixel,
): (index: number | null) => void {
	return (index) => {
		const controller = interaction()
		if (!controller) {
			return
		}
		if (index === null) {
			controller.setControlledFocus(null, { source: 'pointer' })
			return
		}
		const at = pixelOf(index)
		const rect = host()?.getBoundingClientRect()
		if (at && rect) {
			controller.setControlledFocus(
				controller.resolvePointer(rect.left + at.x, rect.top + at.y),
				{ source: 'pointer' },
			)
		}
	}
}
