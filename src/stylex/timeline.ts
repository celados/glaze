import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { sizeThemes } from '../styles/theme-names'
import { timelineStyles as s } from '../styles/timeline.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/timeline`: the Timeline look (an activity list, or the
// steps of a process), one function per part. The raw styles are
// src/styles/timeline.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Timeline {...root()} aria-label="Order">      UI SDK's list
//     <TimelineItem {...item()} status="current">  a grid around its marker
//       <TimelineMarker {...marker()}>             aria-hidden
//         <IconCheck {...tick()} />                shown on a complete step
//       </TimelineMarker>
//       <TimelineConnector {...connector()} />     aria-hidden, dropped on the last
//       <TimelineTitle {...title()}>Shipped</TimelineTitle>
//       <TimelineTime {...time()} datetime="…">May 2</TimelineTime>
//       <TimelineDescription {...description()}>…</TimelineDescription>
//     </TimelineItem>
//   </Timeline>
//
// - States are UI SDK's attributes on every part: `data-complete`,
//   `data-current`, `data-upcoming`, `data-orientation`; `data-last` (or
//   `:last-child` before hydration) on the last item. The tick reads its
//   marker (`[data-complete] > *`). An app's own glyph in the marker takes
//   `glyph()`.

export type TimelineStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent of complete and current steps: a status, `'gray'` (ink) or an
	 * imported brand bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the accent. */
	highContrast?: boolean
}

type TimelinePart =
	| 'root'
	| 'item'
	| 'marker'
	| 'glyph'
	| 'tick'
	| 'connector'
	| 'title'
	| 'time'
	| 'description'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`timelineStyleList(options).title`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function timelineStyleList(
	options: TimelineStyleOptions = {},
): Record<TimelinePart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
		] as StyleXStyles[],
		item: [s.item] as StyleXStyles[],
		marker: [s.marker] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		tick: [s.glyph, s.tick] as StyleXStyles[],
		connector: [s.connector] as StyleXStyles[],
		title: [s.title] as StyleXStyles[],
		time: [s.time] as StyleXStyles[],
		description: [s.description] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TimelinePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Timeline look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles, which
 * compose after its own and win conflicts.
 */
export function timelineStyle(
	options?: TimelineStyleOptions,
): Record<TimelinePart, TimelinePartStyle> {
	const list = timelineStyleList(options)
	const bound = {} as Record<TimelinePart, TimelinePartStyle>
	for (const part of Object.keys(list) as TimelinePart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
