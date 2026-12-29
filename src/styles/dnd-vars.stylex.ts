import * as stylex from '@stylexjs/stylex'

// Per-instance geometry and paint of the drag-and-drop visuals
// (src/styles/dnd.stylex.ts). `dropIndicator()` and `dropOutline()` set them
// from their options; the line and its terminal ring read them, so one element
// draws every edge.
export const dndVars = stylex.defineVars({
	/**
	 * Stroke color: the tone (`brand.focusRing`, or `warning.primary` when
	 * blocked).
	 */
	color: 'currentColor',
	/** The space between two siblings; the line sits in its middle. */
	gap: '0px',
	/** Inline offset of the line or outline (a tree level's indent). */
	indent: '0px',
})

/**
 * Marks a draggable so its `dragHandle({ reveal: 'hover' })` can follow its
 * :hover.
 */
export const dragSourceMarker = stylex.defineMarker()
