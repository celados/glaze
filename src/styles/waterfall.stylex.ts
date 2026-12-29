import * as stylex from '@stylexjs/stylex'

import { danger, info, success, warning } from './status.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// The Fluid waterfall on UI SDK's Waterfall
// (docs/ui-sdk-migration/components/waterfall.md). UI SDK's Styling section:
// the rows are flat siblings of one grid; every part carries the span's state
// (`data-selected`, `data-expanded`, `data-branch`, `data-level`); a row sets
// `--waterfall-level`, `--waterfall-start` and `--waterfall-size`; a tick and a
// mark set `--waterfall-tick` / `--waterfall-mark` (a percentage of the axis).
//
// The root is one grid whose columns every row shares through `subgrid`, so the
// name column, the data columns and the timeline line up without measuring.
// The tick and mark lines hang from the header's axis down through the rows:
// their height is the visible row count times the row height.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const ring = (color: string) => `inset 0 0 0 1px ${color}`
// The bar's pill, drawn while its bar (the pill's parent) is keyboard-focused.
const focusedBar = ':is(:focus-visible > *)'
// A mark label is centered on its line; this keeps half of it inside.
const half = '28px'
// The rows a line crosses (set on the root).
const body = () => `calc(var(--glaze-waterfall-rows, 0) * ${size.control})`

export const waterfallStyles = stylex.create({
	root: {
		display: 'grid',
		minWidth: 0,
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		userSelect: 'none',
		gridTemplateColumns: 'var(--glaze-waterfall-columns)',
	},
	/** The grid's columns and the number of rows its lines cross. */
	layout: (columns: string, rows: number) => ({
		'--glaze-waterfall-columns': columns,
		'--glaze-waterfall-rows': rows,
	}),
	// A header row and a body row are full-width grid items on the root's columns.
	line: {
		display: { default: 'grid', ':is([hidden])': 'none' },
		gridColumn: '1 / -1',
		gridTemplateColumns: 'subgrid',
		alignItems: 'stretch',
		minHeight: size.control,
	},
	headerRow: {
		color: { default: colors.mutedForeground, [forced]: 'CanvasText' },
		fontSize: size.caption,
		lineHeight: size.captionLine,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: { default: colors.border, [forced]: 'CanvasText' },
		boxSizing: 'border-box',
	},
	columnHeader: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		minWidth: 0,
		paddingInline: size.itemPx,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		fontVariantNumeric: 'tabular-nums',
	},
	columnHeaderEnd: { justifyContent: 'flex-end' },
	// The timeline's header holds the axis and the marks; their labels may reach
	// the column's edge, and their lines run below it.
	columnHeaderTimeline: {
		overflow: 'visible',
		paddingInline: 0,
	},
	axis: {
		position: 'absolute',
		inset: 0,
		pointerEvents: 'none',
	},
	// A tick is a plain wrapper: its line and its label place themselves on the
	// axis by `--waterfall-tick`, which they inherit.
	tickLine: {
		position: 'absolute',
		top: 'calc(100% + 1px)',
		insetInlineStart: 'var(--waterfall-tick)',
		width: 1,
		height: body(),
		backgroundColor: { default: colors.border, [forced]: 'GrayText' },
		pointerEvents: 'none',
	},
	tickLabel: {
		visibility: { default: null, ':is([data-overlapping])': 'hidden' },
		position: 'absolute',
		top: 0,
		bottom: 0,
		display: 'flex',
		alignItems: 'center',
		insetInlineStart: 'var(--waterfall-tick)',
		// At the start and end, align the near edge of the label to the axis.
		transform: {
			default: 'translateX(calc(0% - var(--waterfall-tick)))',
			':is([dir="rtl"] *)': 'translateX(var(--waterfall-tick))',
		},
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
	},
	// With marks, the header holds two lines: tick labels above, mark labels below.
	tickLabelRaised: { alignItems: 'flex-start', paddingTop: 2 },
	mark: {
		display: { default: null, ':is([data-outside])': 'none' },
	},
	markLine: {
		position: 'absolute',
		top: 'calc(100% + 1px)',
		insetInlineStart: 'var(--waterfall-mark)',
		width: 0,
		height: body(),
		borderInlineStartWidth: 1,
		borderInlineStartStyle: 'dashed',
		borderInlineStartColor: {
			default: colors.mutedForeground,
			[forced]: 'GrayText',
		},
		pointerEvents: 'none',
	},
	markLabel: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		display: 'flex',
		alignItems: 'flex-end',
		paddingBottom: 2,
		insetInlineStart: `clamp(${half}, var(--waterfall-mark), calc(100% - ${half}))`,
		transform: {
			default: 'translateX(-50%)',
			':is([dir="rtl"] *)': 'translateX(50%)',
		},
		whiteSpace: 'nowrap',
	},
	row: {
		position: 'relative',
		borderRadius: shape.menuItem,
		color: {
			default: colors.mutedForeground,
			':is([data-selected])': colors.foreground,
			':hover': { default: null, [canHover]: colors.foreground },
			[forced]: {
				default: 'CanvasText',
				':is([data-selected])': 'HighlightText',
			},
		},
		// Hover is the sliding highlight (`fluidHoverStyles.highlight`, behind
		// the rows); only the chosen row fills itself.
		backgroundColor: {
			default: 'transparent',
			':is([data-selected])': colors.active,
			[forced]: { default: 'Canvas', ':is([data-selected])': 'Highlight' },
		},
		boxShadow: { default: null, ':focus-visible': ring(brand.focusRing) },
		outline: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': '2px solid CanvasText' },
		},
		outlineOffset: -2,
		cursor: 'pointer',
		transitionProperty: 'color, background-color, box-shadow',
		transitionDuration: { default: '80ms', [reduced]: '0s' },
		transitionTimingFunction: tailwindEase,
	},
	// The name cell: the indicator (or its spacer) then the label, indented by
	// the span's depth (`--waterfall-level`, from the row).
	rowHeader: {
		display: 'flex',
		alignItems: 'center',
		gap: size.gap,
		minWidth: 0,
		paddingInlineStart: `calc(${size.itemPx} + (var(--waterfall-level, 1) - 1) * ${size.icon})`,
		paddingInlineEnd: size.itemPx,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- a focused cell draws the keyboard ring as an inset shadow, like the row
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': ring(brand.focusRing) },
	},
	indicator: {
		display: 'inline-flex',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
		transform: {
			default: null,
			':is([dir="rtl"] *)': 'scaleX(-1)',
			':is([data-expanded])': 'rotate(90deg)',
		},
		transitionProperty: 'transform',
		transitionDuration: { default: motion.fastDuration, [reduced]: '0s' },
		transitionTimingFunction: tailwindEase,
		cursor: 'pointer',
	},
	// A span without children reserves the indicator's width.
	spacer: { display: 'block', flexShrink: 0, width: size.icon },
	glyph: { display: 'block', width: size.icon, height: size.icon },
	label: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	cell: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'flex-end',
		minWidth: 0,
		paddingInline: size.itemPx,
		color: { default: colors.mutedForeground, [forced]: 'inherit' },
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- a focused cell draws the keyboard ring as an inset shadow, like the row
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': ring(brand.focusRing) },
	},
	// The timeline cell: it positions the pill, which carries the look.
	bar: {
		position: 'relative',
		minWidth: 0,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the bar's pill draws the focus ring
		outline: 'none',
	},
	pill: {
		position: 'absolute',
		top: '50%',
		insetInlineStart: 'var(--waterfall-start)',
		width: 'var(--waterfall-size)',
		minWidth: 2,
		height: 6,
		marginTop: -3,
		borderRadius: 3,
		backgroundColor: {
			default: colors.mutedForeground,
			':is([data-selected] > *)': colors.foreground,
			[forced]: {
				default: 'CanvasText',
				':is([data-selected] > *)': 'HighlightText',
			},
		},
		boxShadow: {
			default: null,
			[focusedBar]: `0 0 0 2px ${brand.focusRing}`,
		},
		outline: {
			default: 'none',
			[forced]: { default: 'none', [focusedBar]: '2px solid CanvasText' },
		},
		outlineOffset: 2,
		transitionProperty: 'background-color',
		transitionDuration: { default: '80ms', [reduced]: '0s' },
		transitionTimingFunction: tailwindEase,
	},
	// The optional status of a span: the pill takes that role's solid color.
	toneDanger: { backgroundColor: danger.primary },
	toneWarning: { backgroundColor: warning.primary },
	toneSuccess: { backgroundColor: success.primary },
	toneInfo: { backgroundColor: info.primary },
})
