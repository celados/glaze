import { colors, motion } from '../../styles/tokens.stylex'
import { readMs } from './springs'

// Pragmatic drag and drop's post-move flash
// (@atlaskit/pragmatic-drag-and-drop-flourish/trigger-post-move-flash), on
// Glaze tokens: the moved element's background starts at the selected tint and
// fades back to its own. Pragmatic runs 700ms (@atlaskit/motion `large`); Glaze
// has no such tier, so the flash is three `slow` tiers (3 × 240ms by default),
// read from the element so a theme that retunes motion retunes the flash.
// Public as `@celados/glaze/motion/dnd`.

// The CSS default `ease`, made explicit as pragmatic does.
const flashEase = 'cubic-bezier(0.25, 0.1, 0.25, 1)'
const fallbackSlowMs = 240

const varName = (reference: string) =>
	/^var\((--[^),\s]+)/.exec(reference)?.[1] ?? null

// The neutral selected tint (colors.active), as the selected rows use: a
// brand marks state, it never fills a surface.
const tint = () => {
	const neutral = varName(colors.active)
	return neutral ? `var(${neutral})` : 'transparent'
}

export type FlashOptions = {
	/** Override the duration in ms (default: 3 × the element's `slow` tier). */
	duration?: number
}

/**
 * Flash the background of an element that was just moved, so the eye finds
 * where it landed. Call it after the reorder has rendered (the moved element,
 * not its old position). Skipped under `prefers-reduced-motion: reduce`; the
 * live-region announcement and focus restoration carry the outcome there.
 *
 * A one-shot, not an attachment: it requires nothing of the element's structure
 * and writes no attribute; the Web Animation tints its `background-color` and
 * ends. Returns the running Animation, or null when skipped.
 */
export function flashMoved(
	element: HTMLElement,
	options: FlashOptions = {},
): Animation | null {
	if (typeof element.animate !== 'function') return null
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null
	return element.animate([{ backgroundColor: tint() }, {}], {
		duration:
			options.duration ??
			(readMs(element, motion.slowDuration) ?? fallbackSlowMs) * 3,
		easing: flashEase,
		iterations: 1,
	})
}
