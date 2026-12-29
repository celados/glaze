import * as stylex from '@stylexjs/stylex'

import { colors } from './tokens.stylex'

// Fluid Functionalism's `scroll-fade` and `scroll-divider` utilities
// (app/globals.css). A mask dissolves the content toward the edges that have
// more to scroll; CSS scroll-driven animations make it scroll-aware, so the
// true start/end edge stays crisp until you scroll past it. The divider is the
// hairline that says "the region continues": it cannot live inside the
// scroller (its own mask would erase it on exactly the edge it belongs on), so
// it rides the parent's pseudo-elements and borrows the scroller's timeline by
// name. Without scroll-driven timelines (Firefox) there is neither fade nor
// divider, as upstream: a static fade would sit on edges with nothing past
// them.

/** The fade size and the two scroll-driven edge strengths. */
export const scrollFade = stylex.defineVars({
	size: '48px',
	start: stylex.types.number(1),
	end: stylex.types.number(1),
})

// The start edge is done after one fade size, 0.01% of a range 10,000 times as
// long (FF). Chrome only clears a scroll animation that is still running when
// the scroller stops overflowing: one that finished holds its last value, and
// the first item stays faded with nothing left to scroll. This never finishes.
const startRange = () => `calc(${scrollFade.size} * 10000)`
const revealStart = stylex.keyframes({
	from: { [scrollFade.start]: 1 },
	'0.01%': { [scrollFade.start]: 0 },
	to: { [scrollFade.start]: 0 },
})
const revealEnd = stylex.keyframes({
	from: { [scrollFade.end]: 0 },
	to: { [scrollFade.end]: 1 },
})
const dividerStart = stylex.keyframes({
	from: { opacity: 0 },
	'0.01%': { opacity: 1 },
	to: { opacity: 1 },
})
const dividerEnd = stylex.keyframes({
	from: { opacity: 1 },
	to: { opacity: 0 },
})

const scrolling = '@supports (animation-timeline: scroll())'
const dividing = '@supports (timeline-scope: --sf)'
const scroller = '--sf-scroller'
const mask = `linear-gradient(to bottom, rgba(0, 0, 0, ${scrollFade.start}) 0, #000 ${scrollFade.size}, #000 calc(100% - ${scrollFade.size}), rgba(0, 0, 0, ${scrollFade.end}) 100%)`
// The inline fade runs from the inline start: the scroll timeline's start is
// the right edge in right-to-left text. Not `:dir(rtl)`: Lightning CSS lowers
// it to `:lang()`, which a `dir="rtl"` attribute never matches.
const maskInline = (toward: 'right' | 'left') =>
	`linear-gradient(to ${toward}, rgba(0, 0, 0, ${scrollFade.start}) 0, #000 ${scrollFade.size}, #000 calc(100% - ${scrollFade.size}), rgba(0, 0, 0, ${scrollFade.end}) 100%)`
const rtl = ':is([dir="rtl"] *)'
const maskX = {
	default: null,
	[scrolling]: { default: maskInline('right'), [rtl]: maskInline('left') },
}

export const scrollFadeStyles = stylex.create({
	/** Apply to the scroller (a ScrollArea viewport). */
	fade: {
		maskImage: { default: null, [scrolling]: mask },
		WebkitMaskImage: { default: null, [scrolling]: mask },
		animationName: {
			default: null,
			[scrolling]: `${revealStart}, ${revealEnd}`,
		},
		animationFillMode: { default: null, [scrolling]: 'both, both' },
		animationTimingFunction: { default: null, [scrolling]: 'linear, linear' },
		animationTimeline: {
			default: null,
			[scrolling]: 'scroll(self), scroll(self)',
		},
		animationRangeStart: {
			default: null,
			[scrolling]: `0, calc(100% - ${scrollFade.size})`,
		},
		animationRangeEnd: {
			default: null,
			[scrolling]: `${startRange()}, 100%`,
		},
		// An item scrolled to stops clear of the fade, so its ring is never
		// dimmed (FF). A plain length: UI SDK reads it in px, not `min()` or `%`.
		scrollPaddingBlock: { default: null, [scrolling]: scrollFade.size },
		// The divider borrows the scroller's timeline by name.
		scrollTimelineName: { default: null, [dividing]: scroller },
	},
	/**
	 * FF `scroll-fade-x`: the same fade on the inline start and end edges
	 * (mirrored under an ancestor `[dir="rtl"]`).
	 */
	fadeX: {
		maskImage: maskX,
		WebkitMaskImage: maskX,
		animationName: {
			default: null,
			[scrolling]: `${revealStart}, ${revealEnd}`,
		},
		animationFillMode: { default: null, [scrolling]: 'both, both' },
		animationTimingFunction: { default: null, [scrolling]: 'linear, linear' },
		animationTimeline: {
			default: null,
			[scrolling]: 'scroll(self inline), scroll(self inline)',
		},
		scrollPaddingInline: { default: null, [scrolling]: scrollFade.size },
		animationRangeStart: {
			default: null,
			[scrolling]: `0, calc(100% - ${scrollFade.size})`,
		},
		animationRangeEnd: {
			default: null,
			[scrolling]: `${startRange()}, 100%`,
		},
	},
	/**
	 * Apply to the scroller's parent; the lines ride its pseudo-elements. A
	 * region flush with the panel's own top edge (first child) has nothing above
	 * for content to pass under, and one flush with its bottom edge (last child,
	 * like a list with no footer) has nothing under it: their lines would read as
	 * a stray border or double the panel's own edge, so they are not drawn.
	 */
	divider: {
		position: 'relative',
		timelineScope: { default: null, [dividing]: scroller },
		':first-child::before': { display: 'none' },
		':last-child::after': { display: 'none' },
		'::before': {
			content: { default: null, [dividing]: '""' },
			position: 'absolute',
			left: 0,
			right: 0,
			top: 0,
			height: 1,
			backgroundColor: colors.border,
			pointerEvents: 'none',
			zIndex: 1,
			opacity: 0,
			animationName: dividerStart,
			animationFillMode: 'both',
			animationTimingFunction: 'linear',
			animationTimeline: scroller,
			animationRange: `0 ${startRange()}`,
		},
		'::after': {
			content: { default: null, [dividing]: '""' },
			position: 'absolute',
			left: 0,
			right: 0,
			bottom: 0,
			height: 1,
			backgroundColor: colors.border,
			pointerEvents: 'none',
			zIndex: 1,
			opacity: 0,
			animationName: dividerEnd,
			animationFillMode: 'both',
			animationTimingFunction: 'linear',
			animationTimeline: scroller,
			animationRange: `calc(100% - ${scrollFade.size}) 100%`,
		},
	},
})
