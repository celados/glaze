import type { StyleXStyles } from '@stylexjs/stylex'

import { marqueeStyles as s } from '../styles/marquee.stylex'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/marquee`: the Fluid marquee, content that scrolls
// past in a loop, as part functions for plain elements (no UI SDK part). The
// raw styles are src/styles/marquee.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div role="region" aria-label="Customers" {...root()}>   the clip (edge
//     <div {...track()}>                                    fades); the track
//       <div {...content()}>…items…</div>                    moves by one copy:
//       <div {...content()} aria-hidden="true" inert>…</div>  exactly two
//     </div>                                                 equal copies
//   </div>
//
// - The track must be the root's child: hovering the root or focusing inside
//   it pauses the track (`:hover > *`, `:focus-within > *`).
// - The copy is the same content, hidden from assistive technology and inert,
//   so only the first copy is read and reached with Tab.
// - Reduced motion holds the track at the start; an ancestor `dir="rtl"`
//   scrolls the other way.

export type MarqueeStyleOptions = {
	/** Scrolls top to bottom content upward (a column). */
	vertical?: boolean
	/** Runs the loop backward. */
	reverse?: boolean
	/** Holds the loop still. */
	paused?: boolean
	/** Keeps running under the pointer and focus. */
	pauseOnHover?: boolean
	/** One loop (one copy's travel), in seconds; omitted, 10 loop periods. */
	duration?: number
}

type MarqueePart = 'root' | 'track' | 'content'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`marqueeStyleList(options).track`).
 */
export function marqueeStyleList(
	options: MarqueeStyleOptions = {},
): Record<MarqueePart, StyleXStyles[]> {
	return {
		root: [s.root, options.vertical ? s.rootVertical : null] as StyleXStyles[],
		track: [
			s.track,
			options.vertical ? s.trackVertical : null,
			options.reverse ? s.trackReverse : null,
			options.duration !== undefined ? s.duration(options.duration) : null,
			options.pauseOnHover === false ? s.trackKeepsGoing : null,
			options.paused ? s.trackPaused : null,
		] as StyleXStyles[],
		content: [
			s.content,
			options.vertical ? s.contentVertical : null,
		] as StyleXStyles[],
	}
}

/**
 * The marquee's look as part functions, one per element of the structure above;
 * options apply to every part, extra StyleX styles compose after Glaze's and
 * win conflicts: `const m = marquee({ reverse: true }); <div role="region"
 * aria-label="Logos" {...m.root()}><div {...m.track()}><div
 * {...m.content()}>…</div><div {...m.content()} aria-hidden="true"
 * inert>…</div></div></div>`.
 */
export const marquee = (options?: MarqueeStyleOptions) =>
	bindStyleList(marqueeStyleList(options))
