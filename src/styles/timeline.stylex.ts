import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Timeline on UI SDK's Timeline (docs/ui-sdk-migration/dom-contract.md#timeline):
// a list of events, or the steps of a process with `status`. FF has no
// timeline; this is Glaze's, in FF's vocabulary. Each item is a grid: the
// marker in its own column (a row, horizontal), the connector running from it
// to the next item, and the title, time and description beside (under) it.
// Status reads from UI SDK's attributes on every part: a complete step is a
// solid marker with a tick and an accent connector, the current one a ringed
// marker and foreground text, an upcoming one a hollow marker and muted text
// (muted, not dimmed). Events without a status read as complete-less dots.
// UI SDK's `data-last` on the last item (or `:last-child` before hydration)
// drops its connector. The colors fade over `motion.colorFade`.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const forced = '@media (forced-colors: active)'
const horizontal = ':is([data-orientation="horizontal"])'
const complete = ':is([data-complete])'
const current = ':is([data-current])'
const upcoming = ':is([data-upcoming])'
const last = ':is([data-last], :last-child)'
// The connector reads its item: UI SDK sets `data-last` on the item only.
const lastItem = ':is([data-last] > *, :last-child > *)'
const marker = '20px'
const gap = '16px'

// Token reads stay inside functions called in `stylex.create`.
const accent = () =>
	stylex.firstThatWorks(brand.mark, brand.primary, colors.foreground)

export const timelineStyles = stylex.create({
	/** UI SDK's root: a column of events, or a row of steps. */
	root: {
		display: { default: 'flex', [horizontal]: 'grid' },
		flexDirection: 'column',
		gridAutoFlow: 'column',
		gridAutoColumns: 'minmax(0, 1fr)',
		margin: 0,
		padding: 0,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	/** UI SDK's item: a grid around its marker. */
	item: {
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: `${marker} minmax(0, 1fr)`,
		gridTemplateRows: {
			default: 'auto auto auto',
			[horizontal]: `${marker} auto auto auto`,
		},
		columnGap: { default: '12px', [horizontal]: 0 },
		rowGap: { default: 2, [horizontal]: 6 },
		alignContent: 'start',
		paddingBottom: { default: gap, [last]: 0, [horizontal]: 0 },
		paddingInlineEnd: { default: null, [horizontal]: '12px' },
		borderRadius: shape.small,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 2,
	},
	/** UI SDK's marker: the dot of the event, or the step's state. */
	marker: {
		gridColumn: '1',
		gridRow: '1',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		width: marker,
		height: marker,
		alignSelf: { default: 'start', [horizontal]: 'center' },
		borderRadius: shape.round,
		borderStyle: 'solid',
		borderWidth: { default: 1.5, [current]: 2 },
		borderColor: {
			default: colors.borderStrong,
			[complete]: accent(),
			[current]: accent(),
			[upcoming]: colors.border,
			[forced]: 'CanvasText',
		},
		backgroundColor: {
			default: colors.background,
			[complete]: accent(),
			[forced]: 'Canvas',
		},
		color: {
			default: colors.mutedForeground,
			[complete]: colors.background,
			[current]: accent(),
			[forced]: 'CanvasText',
		},
		transitionProperty: 'border-color, background-color, color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** The marker's glyph: the step's tick, or the app's icon. */
	glyph: { display: 'block', width: 12, height: 12, strokeWidth: 2.5 },
	/** The tick shows only on a complete step. */
	tick: { display: { default: 'none', ':is([data-complete] > *)': 'block' } },
	/** UI SDK's connector: the line to the next event. */
	connector: {
		gridColumn: { default: '1', [horizontal]: '2' },
		gridRow: { default: '2 / span 2', [horizontal]: '1' },
		justifySelf: { default: 'center', [horizontal]: 'stretch' },
		alignSelf: { default: 'stretch', [horizontal]: 'center' },
		width: { default: 1.5, [horizontal]: 'auto' },
		height: { default: 'auto', [horizontal]: 1.5 },
		minHeight: { default: 8, [horizontal]: 0 },
		marginTop: { default: 2, [horizontal]: 0 },
		marginBottom: { default: `calc(-1 * ${gap} + 2px)`, [horizontal]: 0 },
		marginInline: { default: null, [horizontal]: '8px -4px' },
		display: { default: 'block', [lastItem]: 'none' },
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.border,
			[complete]: accent(),
			[forced]: 'CanvasText',
		},
	},
	/** UI SDK's title: the event's name. */
	title: {
		gridColumn: { default: '2', [horizontal]: '1 / -1' },
		gridRow: { default: '1', [horizontal]: '2' },
		minHeight: { default: marker, [horizontal]: null },
		alignContent: 'center',
		fontVariationSettings: { default: font.normal, [current]: font.semibold },
		color: { default: colors.foreground, [upcoming]: colors.mutedForeground },
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	/** UI SDK's time: muted, small. */
	time: {
		gridColumn: { default: '2', [horizontal]: '1 / -1' },
		gridRow: { default: '2', [horizontal]: '3' },
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
	/** UI SDK's description: muted. */
	description: {
		gridColumn: { default: '2', [horizontal]: '1 / -1' },
		gridRow: { default: '3', [horizontal]: '4' },
		margin: 0,
		color: colors.mutedForeground,
	},
})
