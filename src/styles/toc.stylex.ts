import * as stylex from '@stylexjs/stylex'

import {
	brand,
	colors,
	font,
	layer,
	motion,
	shadows,
	shape,
	size,
	zIndex,
} from './tokens.stylex'

// Fluid Functionalism's TableOfContents (registry/default/table-of-contents.tsx,
// craft.md#table-of-contents): a rail of bars in the page margin, one per
// heading, that opens into the list of headings, the rail magnified.
//
// One DOM for both states: a bar is its link drawn small. Closed, the list is
// drawn at the scale that puts its rows a bar apart, each on its bar's line;
// opening scales it up as one thing. The motion (`src/motion/fluid/toc.ts`)
// drives a handful of variables on the rail, and every row reads its place
// from them here, so nothing animates per row and a frame writes only the
// rail:
//
//   --toc-spread       0 closed, 1 open: how far rows have left their bars' lines
//   --toc-zoom         the scale the list is drawn at (pitch / (row + gap), up to 1)
//   --toc-shown        how much of the list shows (labels, surface)
//   --toc-bars         how much of the bars shows (gone well ahead of the list)
//   --toc-anchor       the list's scroll the opening or closing is measured from
//   --toc-rail-scroll  how far a rail cut to its view is scrolled
//   --toc-y            where the open list sits against the rail
//   --toc-head/-tail   the mark's two ends, as row indexes
//   --toc-lit-y, --toc-lit-origin   the hover highlight's ride and pivot
//   --toc-cut          the height the open list is cut to
//
// and per row `--toc-i` (its index, set by the style function). Every value
// above defaults to the closed rail, so the server's HTML draws the bars
// where they belong before any script runs.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const forced = '@media (forced-colors: active)'
/** Rows of one fluid hover scope sit 2px apart; the list and its card pad 4px. */
const GAP = '2px'
const PAD = '4px'
const row = () => size.segmentItem
const pitch = () => size.tocPitch
/** How far row `--toc-i` is moved from its place in the open list to its bar's line. */
const rest = () =>
	`(var(--toc-i, 0) * (${pitch()} - ${row()} - ${GAP}) + ${pitch()} / 2 - ${PAD} - ${row()} / 2)`
const spread = 'var(--toc-spread, 0)'
/**
 * How much of the mark bar `--toc-i` carries: whole between the mark's tail and
 * head, gone one bar past either end.
 */
const mark = `max(0, 1 - max(min(var(--toc-head, -2), var(--toc-tail, -2)) - var(--toc-i, 0), var(--toc-i, 0) - max(var(--toc-head, -2), var(--toc-tail, -2)), 0))`
/** A bar is the foreground at 25% unmarked, whole marked. */
const tone = `calc((0.25 + 0.75 * ${mark}) * 100%)`
/** The line the list scales from: the one its bars start on. */
const inset = () => `calc(${PAD} + ${size.itemPx})`

export const tocStyles = stylex.create({
	// The rail: as wide as its longest bar, a bar's pitch per heading tall (the
	// motion cuts it to the view), taking the pointer 8px past each side.
	nav: {
		position: 'relative',
		// On the nav, not the panel: a sticky or moved rail is a layer of its own,
		// and a z-index inside it cannot rise over the page. Closed, it stays over
		// the page's content while the list fades out (FF).
		zIndex: { default: zIndex.sticky, ':is([data-open])': zIndex.popup },
		flexShrink: 0,
		boxSizing: 'border-box',
		width: 16,
		height: `calc(var(--toc-count, 0) * ${pitch()})`,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		'::before': {
			content: '""',
			position: 'absolute',
			inset: -8,
		},
	},
	count: (count: string) => ({ '--toc-count': count }),
	// The list's box, laid out at its open size around the rail. Closed, only
	// the rail takes the pointer.
	panel: {
		position: 'absolute',
		top: 0,
		width: 'max-content',
		minWidth: 128,
		maxWidth: 'min(280px, calc(100vw - 2rem))',
		pointerEvents: { default: 'none', ':is([data-open] > *)': 'auto' },
	},
	// The list overhangs the rail by its own padding, so a label starts on the
	// line its bar starts on.
	panelLeft: { left: `calc(-1 * ${inset()})` },
	panelRight: { right: `calc(-1 * ${inset()})` },
	// The menus' surface (Menu's popup): two levels above the page, the
	// hairline and level-3 shadow, the popup radius. It scales with the rows
	// from the bars' starting line and the top of the first row.
	surface: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 0,
		borderRadius: shape.menuContainer,
		backgroundColor: layer.popover,
		boxShadow: shadows.shadow3,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		opacity: 'var(--toc-shown, 0)',
		transformOrigin: `${inset()} 0px`,
	},
	surfaceRight: { transformOrigin: `calc(100% - ${inset()}) 0px` },
	// ScrollArea's root and viewport: the list scrolls once it is cut to the
	// view, under the scroll fade, with no scrollbar (FF): the fade tells there
	// is more, and the list opens scrolled to the pointed row on its own.
	scroll: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		maxHeight: 'var(--toc-cut, none)',
	},
	viewport: {
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		height: 'auto',
		maxHeight: 'inherit',
		overscrollBehavior: 'contain',
		scrollbarWidth: 'none',
	},
	list: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: GAP,
		margin: 0,
		padding: PAD,
		listStyle: 'none',
		userSelect: 'none',
	},
	item: { display: 'block', minWidth: 0 },
	// A row: muted at rest, the ink under the highlight, when current and on
	// keyboard focus (the highlight is an open row's focus indicator; closed,
	// the bar takes the focus color). Closed, it sits on its bar's line.
	link: {
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		alignItems: 'center',
		boxSizing: 'border-box',
		minWidth: 0,
		height: row(),
		paddingInline: size.itemPx,
		borderRadius: shape.menuItem,
		whiteSpace: 'nowrap',
		textDecorationLine: 'none',
		cursor: 'pointer',
		color: {
			default: colors.mutedForeground,
			':is([data-fluid-hover-active], [aria-current], :focus-visible)':
				colors.foreground,
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
		translate: `0 calc((1 - ${spread}) * ${rest()})`,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- an open row's focus indicator is the hover highlight and a closed row's its bar (`--toc-bar-ink`), as in FF's menus; forced colors restore a system outline
		outline: {
			default: 'none',
			':focus-visible': {
				default: 'none',
				[forced]: '2px solid Highlight',
			},
		},
		'--toc-bar-ink': { default: null, ':focus-visible': brand.focusRing },
	},
	index: (index: string) => ({ '--toc-i': index }),
	// A bar: 2px high on the rail's outer edge, the foreground toned by the mark
	// (no color transition: the mark sets it frame by frame). It keeps to its
	// line while its row leaves for the list, and is gone well ahead of it.
	bar: {
		pointerEvents: 'none',
		position: 'absolute',
		top: '50%',
		marginTop: -1,
		height: 2,
		borderRadius: 'calc(infinity * 1px)',
		backgroundColor: `var(--toc-bar-ink, color-mix(in oklab, ${colors.foreground} ${tone}, transparent))`,
		opacity: 'calc(var(--toc-bars, 1) * var(--toc-fade, 1))',
		translate: `0 calc(${spread} * (${rest()} + var(--toc-anchor, 0px) - var(--toc-rail-scroll, 0px) - var(--toc-y, 0px)))`,
	},
	barLeft: { left: size.itemPx },
	barRight: { right: size.itemPx },
	bar1: { width: 16 },
	bar2: { width: 12 },
	bar3: { width: 6 },
	// The text scales with the list from the edge its bar starts on. Labels
	// read from the left on either side; levels indent from the left.
	label: {
		display: 'grid',
		flexGrow: 1,
		minWidth: 0,
		opacity: 'var(--toc-shown, 0)',
		scale: 'var(--toc-zoom, 1)',
		transformOrigin: 'left center',
	},
	labelRight: { transformOrigin: 'right center' },
	level1: { paddingLeft: 0 },
	level2: { paddingLeft: size.tocIndent },
	level3: { paddingLeft: `calc(2 * ${size.tocIndent})` },
	// The text and a hidden copy at the heavier weight in one grid cell: the
	// row never changes width when its section becomes the current one.
	text: {
		gridColumnStart: 1,
		gridRowStart: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontVariationSettings: font.normal,
		transitionProperty: 'font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	textCurrent: { fontVariationSettings: font.semibold },
	ghost: {
		gridColumnStart: 1,
		gridRowStart: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		visibility: 'hidden',
		fontVariationSettings: font.semibold,
	},
	// The fluid hover highlight (over `fluidHoverStyles.highlight`): laid out
	// where its row will be, so on the way there it rides that row and takes
	// the list's scale. Its box sits at the list's corner, so its origin is the
	// list's pivot line in the list's own px.
	highlight: {
		borderRadius: shape.menuItem,
		translate: '0 var(--toc-lit-y, 0px)',
		scale: 'var(--toc-zoom, 1)',
		transformOrigin: `${inset()} var(--toc-lit-origin, 0px)`,
	},
	highlightRight: {
		transformOrigin: `calc(100% + ${PAD} - ${size.itemPx}) var(--toc-lit-origin, 0px)`,
	},
	// The cut label's tooltip only shows the words: it never takes the
	// pointer, which would leave the row it names as it appears under it.
	tooltip: {
		pointerEvents: 'none',
	},
})
