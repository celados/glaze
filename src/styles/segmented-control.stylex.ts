import * as stylex from '@stylexjs/stylex'

import { scrollFade } from './scroll-fade.stylex'
import {
	brand,
	colors,
	font,
	layer,
	motion,
	shadows,
	shape,
	size,
} from './tokens.stylex'

// SegmentedControl on UI SDK's SegmentedControl
// (docs/ui-sdk-migration/dom-contract.md#segmented-control): Glaze's segmented
// control (FF's former segmented Tabs, now Glaze-owned). A muted track holds
// the items; the checked one sits on a pill (`layer.indicator`, lifted by
// `shadows.indicator`: shadcn/ui's Tabs look, a soft shadow and no ring in
// light, a hairline in dark), UI SDK's `SegmentedControlIndicator`, placed by the
// `--segmented-control-indicator-*` variables UI SDK measures (read only) and
// travelling on the `moderate` spring. Labels are muted, foreground on hover,
// focus and while checked, and semibold while checked; a hidden semibold copy
// holds the width so the pill never jumps.
//
// Every state is a selector on UI SDK's attributes (`data-checked`,
// `data-disabled`, `data-orientation`) and pseudo-classes.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'
const vertical = ':is([data-orientation="vertical"])'
const disabled = ':is([data-disabled])'
const inChecked = ':is([data-slot="segmented-control-item"][data-checked] *)'
const inFocused = ':is([data-slot="segmented-control-item"]:focus-visible *)'
const inHovered =
	':is([data-slot="segmented-control-item"]:not([data-disabled]):hover *)'
const v = (side: string) => `var(--segmented-control-indicator-${side})`

// Token reads stay inside functions called in `stylex.create`.
const travel = () =>
	[1, 2, 3, 4].map(() => motion.moderateSpringDuration).join(', ')
const travelEasing = () =>
	[1, 2, 3, 4].map(() => motion.moderateSpringEasing).join(', ')

export const segmentedControlStyles = stylex.create({
	/** UI SDK's root: the muted track. */
	root: {
		position: 'relative',
		isolation: 'isolate',
		display: 'inline-flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		alignItems: 'stretch',
		gap: 2,
		boxSizing: 'border-box',
		padding: size.segmentPad,
		borderRadius: `calc(${shape.bg} + ${size.segmentPad})`,
		backgroundColor: { default: colors.muted, [forced]: 'Canvas' },
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: 'CanvasText',
		fontFamily: font.sans,
		lineHeight: 1.5,
		userSelect: 'none',
		opacity: { default: null, [disabled]: 0.5 },
	},
	/** `overflow: 'wrap'`: caps width at the container so items tighten and wrap. */
	wrapRoot: {
		maxWidth: '100%',
	},
	/**
	 * `overflow: 'scroll'`: caps width at the container and scrolls horizontal
	 * options sideways with the platform scrollbar hidden.
	 */
	scrollRoot: {
		maxWidth: '100%',
		overflowX: { default: 'auto', [vertical]: 'visible' },
		scrollbarWidth: 'none',
		'::-webkit-scrollbar': { display: 'none' },
	},
	/** Compact edge fade when `overflow: 'scroll'` overflows horizontally. */
	fadeSize: { [scrollFade.size]: '24px' },
	/** UI SDK's indicator: the pill behind the checked item. */
	indicator: {
		position: 'absolute',
		zIndex: -1,
		boxSizing: 'border-box',
		left: v('left'),
		top: v('top'),
		width: v('width'),
		height: v('height'),
		borderRadius: shape.bg,
		backgroundColor: layer.indicator,
		boxShadow: shadows.indicator,
		pointerEvents: 'none',
		outlineStyle: { default: null, [forced]: 'solid' },
		outlineWidth: { default: null, [forced]: 2 },
		outlineColor: { default: null, [forced]: 'Highlight' },
		outlineOffset: { default: null, [forced]: -2 },
		transitionProperty: {
			default: 'left, top, width, height',
			[reduced]: 'none',
		},
		transitionDuration: travel(),
		transitionTimingFunction: travelEasing(),
	},
	/** UI SDK's item: a transparent button over the pill. */
	item: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: size.gap,
		boxSizing: 'border-box',
		minHeight: size.segmentItem,
		paddingInline: size.px,
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.bg,
		backgroundColor: 'transparent',
		font: 'inherit',
		color: 'inherit',
		cursor: { default: 'pointer', [disabled]: 'default' },
		opacity: { default: null, [disabled]: 0.5 },
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 1,
	},
	/** `overflow: 'wrap'`: tighter inline padding and symmetric vertical breathing room. */
	wrapItem: {
		minWidth: 0,
		paddingInline: size.itemPx,
		paddingBlock: `calc((${size.segmentItem} - ${size.bodyLine}) / 2)`,
	},
	/** `overflow: 'scroll'`: keeps single-line items at their natural width inside the scroller. */
	scrollItem: {
		flexShrink: 0,
	},
	/** The leading glyph. */
	glyph: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		strokeWidth: { default: 1.5, [inChecked]: 2 },
	},
	/** The label cell: two stacked copies, the hidden one semibold. */
	labelCell: {
		display: 'inline-grid',
		whiteSpace: 'nowrap',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[inChecked]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inChecked]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
		},
		fontVariationSettings: { default: font.normal, [inChecked]: font.semibold },
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	wrapLabelCell: {
		whiteSpace: 'normal',
		textAlign: 'center',
		overflowWrap: 'break-word',
	},
	stack: {
		gridColumnStart: 1,
		gridRowStart: 1,
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	wrapStack: {
		textBoxTrim: 'none',
	},
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
})
