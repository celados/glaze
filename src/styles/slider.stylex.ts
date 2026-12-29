import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape } from './tokens.stylex'

// Fluid Functionalism Slider (registry/radix/slider.tsx) on UI SDK's Slider
// (docs/ui-sdk-migration/dom-contract.md#slider), in FF's two designs:
//
// - `track` (FF's compact design): a white knob per value (UI SDK's thumbs) on
//   an 18px pill (Glaze's), the fill (UI SDK's indicator) from the pill's start,
//   and the value at a side, above, below, or in a bubble over each thumb.
// - `pips` and `scrubber` (FF's default-density row): a 32px bordered row the
//   fill floods up to a 2px handle line (the thumb), with the label and value
//   inside; `pips` adds a dot per step.
//
// FF hard-codes the slider's metrics (32px row, 13px text, 20px thumb box), so
// they stay literals. UI SDK places thumbs and the indicator with inline
// percentages of its track (`inset-inline`, `width`, `bottom`, `height`); Glaze
// sizes and offsets the track so those percentages land where FF draws them.
// The root's `--glaze-slider-*` properties (the value as fractions, written
// from UI SDK's state) carry what a percentage cannot: FF's pips fill edge, its
// handle offsets and the dots the fill covers. Every move is a CSS transition
// on the generated spring tokens: off while a thumb is dragged (the thumb sits
// under the pointer), except while a press on the track still springs there
// (`[data-track-press]`, src/motion/fluid/slider.ts).
// `stylex.when.*` compiles only inline, inside `stylex.create`.

/** On the slider root: hovering the row lights its text and line. */
export const sliderMarker = stylex.defineMarker()

const mouseHover = ':is([data-mouse-hover])'
const thumbTipVisible = ':is([data-mouse-hover], [data-dragging])'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'
const vertical = ':is([data-orientation="vertical"])'
const dragging = ':is([data-dragging])'
const disabled = ':is([data-disabled])'
const focused = ':has(:focus-visible)'
const shown = ':is([data-shown])'
const glide = ':is([data-glide])'
const flip = ':is([data-flip])'
// Token reads stay inside functions called in `stylex.create`, so the vars
// module is not kept in the runtime JS.
// Tailwind v4 rounded-full (`shape.round`), squared by the sharp shape.
const full = () => shape.round
const mix = (amount: number) =>
	`color-mix(in srgb, ${colors.foreground} ${amount}%, transparent)`
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// FF `duration-100` on the value's weight, and the hover value's 100ms show
// delay: the fast tier's CSS time (80ms) at 5/4.
const fast100 = () => `calc(${motion.fastDuration} * 5 / 4)`
// FF's 150ms hover-preview fade: the moderate tier's CSS time (160ms) at 15/16.
const preview150 = () => `calc(${motion.moderateDuration} * 15 / 16)`
// The fast exit tween, a unitless number of seconds, as a CSS time.
const fastExit = () => `calc(${motion.fastExit} * 1s)`

// The value as fractions of the travel (0 to 1), written on the root from UI
// SDK's state: the first and last thumb, and 1 while one value sits at `min`.
const p0 = 'var(--glaze-slider-p0, 0)'
const p1 = 'var(--glaze-slider-p1, 0)'
const atMin = 'var(--glaze-slider-min, 0)'
// 1 left to right, -1 right to left (a transform has no logical form).
const dir = 'var(--glaze-slider-dir, 1)'
const big = 100000

// What moves when the value moves: a thumb's place, the fill's extent.
const thumbTravel = 'inset-inline-start, inset-inline-end, bottom'
const fillTravel = 'inset-inline-start, width, bottom, height'

export const sliderStyles = stylex.create({
	root: {
		position: 'relative',
		width: '100%',
		fontFamily: font.sans,
		lineHeight: 1.5,
		userSelect: 'none',
		touchAction: 'none',
		opacity: { default: null, [disabled]: 0.5 },
		pointerEvents: { default: null, [disabled]: 'none' },
		'--glaze-slider-dir': { default: '1', ':is([dir="rtl"] *)': '-1' },
	},
	/** The value as fractions, from UI SDK's state (see the header). */
	value: (first: number, last: number, min: number) => ({
		'--glaze-slider-p0': first,
		'--glaze-slider-p1': last,
		'--glaze-slider-min': min,
	}),

	// --- `track` (FF compact) ---
	rootTrack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 0,
		overflow: 'visible',
	},
	/** The value at a side (`left`, `right`). */
	rootInline: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 8,
	},
	rootVertical: {
		height: '100%',
		width: 'auto',
		alignItems: 'center',
	},
	/** Holds the control: the hover target of the bubbles and the preview. */
	area: {
		position: 'relative',
		flex: '1 1 0%',
		overflow: 'visible',
	},
	areaInline: { height: 36 },
	areaBlock: { height: 20 },
	/** `tooltip`: room above for the value bubbles. */
	areaTooltip: { height: 36, paddingTop: 16 },
	areaVertical: { height: '100%', minHeight: 120, width: 36 },
	/** UI SDK's control: the press target, reaching 8px past either end. */
	control: {
		position: 'relative',
		// The track's margin stays inside (no collapse through the control).
		display: 'flow-root',
		width: '100%',
		height: { default: 36, [vertical]: '100%' },
		cursor: { default: 'ew-resize', [vertical]: 'ns-resize' },
		touchAction: 'none',
		'::before': {
			content: '""',
			position: 'absolute',
			insetBlock: { default: 0, [vertical]: -8 },
			insetInline: { default: -8, [vertical]: 0 },
		},
	},
	/**
	 * Glaze's pill: the visible track, 1px inside the 20px thumb box at either
	 * end.
	 */
	pill: {
		position: 'absolute',
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: { default: colors.border, [forced]: 'CanvasText' },
		overflow: 'hidden',
		borderRadius: full(),
		backgroundColor: 'transparent',
		pointerEvents: 'none',
		top: {
			default: 9,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 1,
		},
		bottom: {
			default: null,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 1,
		},
		left: {
			default: 1,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 9,
		},
		right: {
			default: 1,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: null,
		},
		height: {
			default: 18,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 'auto',
		},
		width: {
			default: 'auto',
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 18,
		},
	},
	/**
	 * UI SDK's track (UI SDK makes it `position: relative`, so it sits in flow):
	 * the span of the knobs' centers, 10px in from either end of the control, as
	 * tall as the pill's inside.
	 */
	track: {
		boxSizing: 'border-box',
		marginTop: { default: 10, [vertical]: 10 },
		marginInline: { default: 10, [vertical]: 10 },
		height: { default: 16, [vertical]: 'calc(100% - 20px)' },
		width: { default: 'auto', [vertical]: 16 },
	},
	// Glaze's own elements carry no `data-orientation`: they read the root's.
	// A press on the track springs to the point (`data-track-press` on the root);
	// the drag that follows it does not.
	/** UI SDK's indicator: the fill, under the preview and the dots. */
	fill: {
		zIndex: 1,
		boxSizing: 'content-box',
		pointerEvents: 'none',
		backgroundColor: {
			default: colors.selectedFill,
			[forced]: 'Highlight',
		},
		transitionProperty: {
			default: fillTravel,
			[dragging]: {
				default: 'none',
				[stylex.when.ancestor(':is([data-track-press])', sliderMarker)]:
					fillTravel,
			},
			[reduced]: 'none',
		},
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	/**
	 * `highContrast`: the fill is the ink instead of FF's soft selected fill, so
	 * the value reads against the rail at 3:1 or more. Never the brand: a
	 * slider's fill is a selection, and selections stay neutral.
	 */
	fillHigh: {
		backgroundColor: { default: colors.foreground, [forced]: 'Highlight' },
	},
	/**
	 * One value fills from the pill's inner start to 1px past the knob's center
	 * (FF's `x + 10 - 1`), rounded with the pill.
	 */
	fillSingle: {
		marginInlineStart: { default: -8, [vertical]: 0 },
		paddingInlineStart: { default: 8, [vertical]: 0 },
		paddingInlineEnd: { default: 1, [vertical]: 0 },
		marginBlockEnd: { default: 0, [vertical]: -8 },
		paddingBlockEnd: { default: 0, [vertical]: 8 },
		paddingBlockStart: { default: 0, [vertical]: 1 },
		borderStartStartRadius: { default: full(), [vertical]: 0 },
		borderEndStartRadius: full(),
		borderEndEndRadius: { default: 0, [vertical]: full() },
	},
	/** A range fills from 1px past the first knob's center to 1px past the last's. */
	fillRange: {
		marginInlineStart: { default: 1, [vertical]: 0 },
		marginBlockEnd: { default: 0, [vertical]: 1 },
	},
	/** UI SDK's thumb: a 20px box, FF's 16px white knob inside it. */
	thumb: {
		zIndex: 10,
		boxSizing: 'border-box',
		width: 20,
		height: 20,
		borderRadius: full(),
		cursor: 'inherit',
		// FF's ring: 24px around the 20px box, faded in on keyboard focus.
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineOffset: 1,
		outlineColor: {
			default: 'transparent',
			[focused]: { default: brand.focusRing, [forced]: 'Highlight' },
		},
		// Springs to a pressed spot, a key's step or a new value; follows the
		// pointer exactly while dragged. Reduced motion keeps the ring's fade.
		transitionProperty: {
			default: `${thumbTravel}, outline-color`,
			[dragging]: {
				default: 'outline-color',
				[stylex.when.ancestor(':is([data-track-press])', sliderMarker)]:
					`${thumbTravel}, outline-color`,
			},
			[reduced]: 'outline-color',
		},
		transitionDuration: `${motion.moderateSpringDuration}, ${motion.moderateSpringDuration}, ${motion.moderateSpringDuration}, ${motion.fastSpringDuration}`,
		transitionTimingFunction: `${motion.moderateSpringEasing}, ${motion.moderateSpringEasing}, ${motion.moderateSpringEasing}, ${motion.fastSpringEasing}`,
		'::before': {
			content: '""',
			position: 'absolute',
			top: '50%',
			left: '50%',
			translate: '-50% -50%',
			width: 16,
			height: 16,
			borderRadius: full(),
			backgroundColor: {
				default: 'var(--slider-knob, white)',
				[forced]: { default: 'CanvasText', [disabled]: 'GrayText' },
			},
			borderWidth: 'var(--slider-knob-edge-width, 0px)',
			borderStyle: 'solid',
			borderColor: 'var(--slider-knob-edge, transparent)',
			boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
		},
	},

	/** Glaze's step dots on the pill, at their numeric places. */
	dots: {
		position: 'absolute',
		zIndex: 3,
		pointerEvents: 'none',
		left: {
			default: 0,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 9,
		},
		right: {
			default: 0,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: null,
		},
		top: {
			default: 9,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 0,
		},
		bottom: {
			default: null,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 0,
		},
		height: {
			default: 18,
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 'auto',
		},
		width: {
			default: 'auto',
			[stylex.when.ancestor(
				':is([data-orientation="vertical"])',
				sliderMarker,
			)]: 18,
		},
	},
	dotCell: {
		position: 'absolute',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 0,
		height: 0,
	},
	/** A dot at `fraction` of the travel: hidden where the fill covers it. */
	dotAt: (fraction: number) => ({
		'--glaze-slider-f': fraction,
	}),
	dotHorizontal: {
		top: '50%',
		left: 'calc(10px + var(--glaze-slider-f) * (100% - 20px))',
	},
	dotVertical: {
		left: '50%',
		bottom: 'calc(10px + var(--glaze-slider-f) * (100% - 20px))',
	},
	dot: {
		flexShrink: 0,
		borderRadius: full(),
		backgroundColor: {
			default: colors.mutedForeground,
			[forced]: 'CanvasText',
		},
		// FF masks the dots out under the fill.
		opacity: `calc(0.3 * clamp(0, (var(--glaze-slider-f) - ${p0}) * ${big}, 1))`,
		// FF's dots grow 1.25x while the slider is hovered.
		width: {
			default: 4,
			[stylex.when.ancestor(mouseHover, sliderMarker)]: 5,
		},
		height: {
			default: 4,
			[stylex.when.ancestor(mouseHover, sliderMarker)]: 5,
		},
		transitionProperty: 'width, height',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	/** A range shows the dots outside its two ends. */
	dotRange: {
		opacity: `calc(0.3 * (clamp(0, (${p0} - var(--glaze-slider-f)) * ${big}, 1) + clamp(0, (var(--glaze-slider-f) - ${p1}) * ${big}, 1)))`,
	},

	/** The hover preview: from the nearest knob to where a press would land. */
	preview: {
		position: 'absolute',
		height: '100%',
		zIndex: 2,
		pointerEvents: 'none',
		backgroundColor: `color-mix(in srgb, ${colors.accent} 40%, transparent)`,
		opacity: { default: 0, [shown]: 1 },
		transitionProperty: 'opacity',
		transitionDuration: preview150(),
		// FF's `{ duration: 0.15 }` with no ease: Motion's default tween ease,
		// "easeOut", which its WAAPI path writes as CSS `ease-out`.
		transitionTimingFunction: 'ease-out',
	},
	/** The row's preview fills its height. */
	previewRow: {
		top: 0,
		bottom: 0,
		height: 'auto',
		zIndex: 3,
	},

	/** A value bubble: centered on its x, faded and lifted in. */
	tip: {
		position: 'absolute',
		translate: '-50% 0',
		pointerEvents: 'none',
		zIndex: 20,
	},
	/**
	 * The hover value, 20px above the pill's box; flipped (`data-flip`, no room
	 * above), as far below it. Between steps far enough apart (`data-glide`) it
	 * glides from one to the next on the fast spring.
	 */
	tipHover: {
		top: { default: -20, [flip]: 'auto' },
		bottom: { default: 'auto', [flip]: -20 },
		transitionProperty: { default: 'none', [glide]: 'left', [reduced]: 'none' },
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/** The row's hover value, 30px above it (or below), gliding the same way. */
	tipRow: {
		top: { default: -30, [flip]: 'auto' },
		bottom: { default: 'auto', [flip]: -30 },
		transitionProperty: { default: 'none', [glide]: 'left', [reduced]: 'none' },
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/** `tooltip`: each thumb's bubble, 16px above the area. */
	tipThumb: { top: -40, left: '50%' },
	tipInner: {
		opacity: 0,
		// Leaving: the fast exit tween.
		transitionProperty: 'opacity, transform',
		transitionDuration: fastExit(),
		transitionTimingFunction: 'ease-out',
		transitionDelay: '0s',
	},
	/**
	 * The hover bubble (`data-shown`) shows 100ms after the pointer arrives (FF's
	 * delay).
	 */
	tipInnerHover: {
		opacity: { default: 0, [shown]: 1 },
		// Lifted in toward the track, from below it when flipped.
		transform: {
			default: 'translateY(4px)',
			[':is([data-flip]:not([data-shown]))']: 'translateY(-4px)',
			[shown]: 'none',
			[reduced]: 'none',
		},
		transitionDuration: {
			default: fastExit(),
			[shown]: motion.fastSpringDuration,
		},
		transitionTimingFunction: {
			default: 'ease-out',
			[shown]: motion.fastSpringEasing,
		},
		transitionDelay: { default: '0s', [shown]: fast100() },
	},
	/** `tooltip`: shown while the area is hovered or a thumb is pressed. */
	tipInnerThumb: {
		opacity: {
			default: 0,
			[stylex.when.ancestor(thumbTipVisible, sliderMarker)]: 1,
		},
		transform: {
			default: 'translateY(4px)',
			[stylex.when.ancestor(thumbTipVisible, sliderMarker)]: 'none',
			[reduced]: 'none',
		},
		transitionDuration: {
			default: fastExit(),
			[stylex.when.ancestor(thumbTipVisible, sliderMarker)]:
				motion.fastSpringDuration,
		},
		transitionTimingFunction: {
			default: 'ease-out',
			[stylex.when.ancestor(thumbTipVisible, sliderMarker)]:
				motion.fastSpringEasing,
		},
	},
	/** Inline in its box, as FF's (the line box sets the box's height). */
	bubble: {
		fontSize: 12,
		lineHeight: '16px',
		color: colors.background,
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
		backgroundColor: { default: colors.foreground, [forced]: 'CanvasText' },
		paddingInline: 8,
		paddingBlock: 4,
		borderRadius: shape.bg,
		fontVariationSettings: font.normal,
	},

	// The `track` look's value: a click-to-edit label at a side, above or below.
	display: {
		display: 'inline-grid',
		flexShrink: 0,
		fontSize: 13,
		lineHeight: 1,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
		// Heavier while the area is hovered or a thumb pressed.
		fontVariationSettings: {
			default: font.normal,
			[dragging]: font.semibold,
			[stylex.when.ancestor(mouseHover, sliderMarker)]: font.semibold,
		},
		transitionProperty: 'font-variation-settings',
		transitionDuration: fast100(),
		transitionTimingFunction: tailwindEase,
	},
	cell: { gridColumnStart: 1, gridRowStart: 1 },
	ghost: {
		visibility: 'hidden',
		whiteSpace: 'nowrap',
		fontVariationSettings: font.semibold,
	},
	nowrap: { whiteSpace: 'nowrap' },
	muted: { color: colors.mutedForeground },
	separator: { marginInline: 4, color: colors.mutedForeground },
	editable: {
		cursor: 'text',
		userSelect: 'none',
	},
	editGrid: { display: 'inline-grid', fontSize: 13, lineHeight: '20px' },
	editRow: { display: 'flex', alignItems: 'center', gap: 4 },
	input: {
		width: '5ch',
		backgroundColor: 'transparent',
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- inline value editor: mounted only while editing and always focused; the caret marks it
		outline: 'none',
		borderWidth: 0,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: { default: colors.border, [forced]: 'CanvasText' },
		textAlign: 'center',
		borderRadius: shape.input,
		// iOS Safari zooms into a focused field under 16px (FF fieldTouchClass).
		fontSize: { default: 'inherit', '@media (pointer: coarse)': '16px' },
		fontVariationSettings: font.normal,
		padding: 0,
		margin: 0,
		'::-webkit-inner-spin-button': { height: 'auto' },
		'::-webkit-outer-spin-button': { height: 'auto' },
	},

	// --- `pips` / `scrubber` (FF default density) ---
	/** UI SDK's control around the row: the press target, 8px past either end. */
	controlRow: {
		position: 'relative',
		width: '100%',
		touchAction: 'none',
		'::before': {
			content: '""',
			position: 'absolute',
			insetBlock: 0,
			insetInline: -8,
			cursor: 'ew-resize',
		},
	},
	/** Glaze's row: FF's 32px bordered box, ringed on keyboard focus. */
	row: {
		position: 'relative',
		boxSizing: 'border-box',
		width: '100%',
		height: 32,
		userSelect: 'none',
		touchAction: 'none',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: { default: colors.border, [forced]: 'CanvasText' },
		overflow: 'hidden',
		cursor: 'ew-resize',
		borderRadius: shape.bg,
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineOffset: 2,
		outlineColor: {
			default: 'transparent',
			[focused]: { default: brand.focusRing, [forced]: 'Highlight' },
		},
		transitionProperty: 'outline-color',
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/** Scrubber: the label and value in a flex layer over the row. */
	scrubberLayer: {
		position: 'absolute',
		inset: 0,
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		paddingInline: 16,
		pointerEvents: 'none',
	},
	/**
	 * UI SDK's track spans the row's border box (1px past its padding box each
	 * way), so a press maps to the value over the whole row as FF's does.
	 */
	trackRow: {
		marginInline: -1,
		height: '100%',
	},
	pips: {
		position: 'absolute',
		inset: 0,
		display: 'flex',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingInline: 12,
		pointerEvents: 'none',
		zIndex: 1,
		// FF masks the pips out up to the fill's edge (`fillEdge` below).
		maskImage: `linear-gradient(to right, transparent calc(${p0} * 100% + 20px - 20px * ${p0} - 20px * ${atMin}), black calc(${p0} * 100% + 22px - 20px * ${p0} - 20px * ${atMin}))`,
	},
	pipCell: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 5,
		height: 5,
	},
	/** The pip at the value is ink, the rest muted. */
	pip: {
		borderRadius: full(),
		width: 5,
		height: 5,
		backgroundColor: {
			default: `color-mix(in srgb, ${colors.foreground} calc(clamp(0, 1 - max(var(--glaze-slider-f) - ${p0}, ${p0} - var(--glaze-slider-f)) * ${big}, 1) * 100%), ${colors.mutedForeground})`,
			[forced]: 'CanvasText',
		},
		opacity: `calc(0.3 + 0.7 * clamp(0, 1 - max(var(--glaze-slider-f) - ${p0}, ${p0} - var(--glaze-slider-f)) * ${big}, 1))`,
		transitionProperty: 'background-color, opacity',
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	textLayer: {
		position: 'absolute',
		inset: 0,
		display: 'flex',
		alignItems: 'center',
		paddingInline: 8,
		pointerEvents: 'none',
	},
	occluderLayer: { zIndex: 2 },
	labelLayer: { zIndex: 4 },
	/**
	 * Transparent copies of the row text on the page background keep pips off the
	 * words.
	 */
	occluder: {
		fontSize: 13,
		lineHeight: '20px',
		paddingInline: 8,
		backgroundColor: colors.background,
		color: 'transparent',
		userSelect: 'none',
		whiteSpace: 'nowrap',
	},
	text: {
		fontSize: 13,
		lineHeight: '20px',
		paddingInline: 8,
		whiteSpace: 'nowrap',
	},
	tabular: { fontVariantNumeric: 'tabular-nums' },
	pushEnd: { marginInlineStart: 'auto' },
	alignEnd: { textAlign: 'end' },
	/** Reserves `format(max)`'s length so the value keeps its width. */
	minCh: (length: number) => ({ minWidth: `${length}ch` }),
	scrubberLabel: {
		fontSize: 13,
		lineHeight: '20px',
		flexShrink: 0,
		zIndex: 10,
		whiteSpace: 'nowrap',
	},
	spacer: { flex: '1 1 0%' },
	scrubberValue: {
		fontSize: 13,
		lineHeight: '20px',
		flexShrink: 0,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'end',
		zIndex: 10,
		whiteSpace: 'nowrap',
	},
	/** Row text: muted at rest, ink while the row is hovered or focused. */
	rowText: {
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(':has(:focus-visible)', sliderMarker)]:
				colors.foreground,
			[stylex.when.ancestor(mouseHover, sliderMarker)]: colors.foreground,
		},
		transitionProperty: 'color',
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/** The row's fill: FF springs it on the fast tier. */
	fillRow: {
		pointerEvents: 'none',
		boxSizing: 'content-box',
		backgroundColor: {
			default: colors.active,
			[forced]: 'Highlight',
		},
		// The track starts 1px before the row's padding box.
		marginInlineStart: 1,
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/**
	 * Pips: FF's fill edge runs from 20px at the minimum to the row's end at the
	 * maximum (`p * w + 20 - 20p`), and empties at the minimum.
	 */
	fillPips: {
		zIndex: 3,
		paddingInlineEnd: `calc(max(0px, 20px - 22px * ${p0}) - 20px * ${atMin})`,
		maxWidth: `calc(20px + ${p0} * (100% - 22px))`,
		// FF springs the fill on every snap, a drag too.
		transitionProperty: {
			default: `${fillTravel}, padding-inline-end, max-width`,
			[reduced]: 'none',
		},
	},
	/** Scrubber: the fill is the value's share of the row, glued to a drag. */
	fillScrubber: {
		maxWidth: `calc(${p0} * (100% - 2px))`,
		transitionProperty: {
			default: `${fillTravel}, max-width`,
			[dragging]: {
				default: 'none',
				[stylex.when.ancestor(':is([data-track-press])', sliderMarker)]:
					`${fillTravel}, max-width`,
			},
			[reduced]: 'none',
		},
	},
	/**
	 * `highContrast` on a row: the handle line is the ink at rest too (the row's
	 * fill stays soft, since the label and value sit on it).
	 */
	lineHigh: {
		backgroundColor: {
			default: colors.foreground,
			[forced]: { default: 'CanvasText', [disabled]: 'GrayText' },
		},
	},
	/** UI SDK's thumb on the row: FF's 2px handle line. */
	line: {
		zIndex: 3,
		width: 2,
		height: {
			default: 'calc(100% - 16px)',
			[stylex.when.ancestor(':has(:focus-visible)', sliderMarker)]:
				'calc(100% - 14px)',
			[stylex.when.ancestor(mouseHover, sliderMarker)]: 'calc(100% - 14px)',
		},
		borderRadius: full(),
		backgroundColor: {
			default: mix(25),
			[focused]: colors.foreground,
			[stylex.when.ancestor(mouseHover, sliderMarker)]: mix(50),
			[forced]: { default: 'CanvasText', [disabled]: 'GrayText' },
		},
		cursor: 'inherit',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the row's outline is the focus ring (row), and the line darkens
		outlineStyle: 'none',
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/** Pips: the line's center runs 12px in from each end (`12 + p(w - 24)`). */
	linePips: {
		transform: `translateX(calc((13px - 26px * ${p0}) * ${dir}))`,
		transitionProperty: {
			default: `${thumbTravel}, transform, height, background-color`,
			[reduced]: 'height, background-color',
		},
	},
	/**
	 * Scrubber: the line sits 8px behind the fill's edge, and 17px further in at
	 * the minimum so it stays visible; FF's 8px grab strip behind the edge.
	 */
	lineScrubber: {
		zIndex: 10,
		transform: `translateX(calc((-7px - 2px * ${p0} + 17px * ${atMin}) * ${dir}))`,
		transitionProperty: {
			default: `${thumbTravel}, transform, height, background-color`,
			[dragging]: {
				default: 'transform, height, background-color',
				[stylex.when.ancestor(':is([data-track-press])', sliderMarker)]:
					`${thumbTravel}, transform, height, background-color`,
			},
			[reduced]: 'height, background-color',
		},
		'::after': {
			content: '""',
			position: 'absolute',
			insetBlock: -8,
			insetInlineStart: 1,
			insetInlineEnd: -7,
			cursor: 'ew-resize',
		},
	},

	/** `thumbColor`: the knob's fill. */
	knobColor: (color: string) => ({ '--slider-knob': color }),
	/** `thumbBorderColor`: a 1px edge on the knob. */
	knobEdge: (color: string) => ({
		'--slider-knob-edge': color,
		'--slider-knob-edge-width': '1px',
	}),
})
