// The look of an element the motion generates itself (a hover highlight, a
// selection block, a focus ring, a rolling word). Internal: the motion modules
// take it as an option and write it onto the elements they create.

import type { StyleProps } from '../../stylex/compose'

/**
 * A generated element's look: a style function's result, `{ class, style }`
 * (`fluidHoverHighlight()`, `table().highlight()`). Both land on the element,
 * so a dynamic StyleX style keeps its inline variables. `style` keys are CSS
 * names (custom properties, kebab-case), as style functions write them.
 */
export type LayerStyle = Readonly<StyleProps>

/** Writes `look` onto an element the motion created. */
export function applyLayerStyle(element: HTMLElement, look: LayerStyle) {
	element.className = look.class ?? ''
	for (const [name, value] of Object.entries(look.style ?? {}))
		if (value != null) element.style.setProperty(name, String(value))
}
