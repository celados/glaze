import * as stylex from '@stylexjs/stylex'

import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
	zIndex,
} from './tokens.stylex'

// NavigationMenu on UI SDK's NavigationMenu
// (docs/ui-sdk-migration/dom-contract.md#navigation-menu): a bar of triggers
// and links whose panels open in one shared viewport. FF has no navigation
// menu; this is Glaze's, in FF's vocabulary: ghost triggers with a chevron
// that turns while open, a soft pill (UI SDK's indicator) under the open
// trigger that travels on the `moderate` spring, and the popup surface for the
// viewport. UI SDK owns opening (hover, press, keyboard), placement, the
// viewport's size (`--viewport-width` / `--viewport-height`) and presence.
//
// Motion is CSS on UI SDK's attributes (styling guide of the page, "Contents
// in the Viewport"): the viewport resizes and moves with the open panel on the
// `moderate` spring, enters from 96% and fades out on the `moderate` exit;
// panels slide in from the side the next item is on (`data-motion`). Reduced
// motion keeps the fades and drops every movement and resize.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'
const vertical = ':is([data-orientation="vertical"])'
const open = ':is([data-open])'
const disabled = ':is([data-disabled])'
const currentSection =
	':is([aria-current="true"], [data-current-section]):not([aria-current="page"])'
const inVertical = ':is([data-orientation="vertical"] *)'
const hidden = ':is([data-starting-style], [data-ending-style])'
const exiting = ':is([data-ending-style])'
// Not `:dir(rtl)`: Lightning CSS lowers it to `:lang()`.
const rtl = ':is([dir="rtl"] *)'
// A panel inside the shared viewport (else it is its own popup).
const inViewport = ':is([data-slot="navigation-menu-viewport"] > *)'
// A link directly in the bar (an item's own link, beside the triggers), and its
// states there: it wears a trigger's look, not a panel row's. Each selector is
// more specific than the one before, so the states win without ordering.
const barLink = ':is([data-slot="navigation-menu-list"] > li > *)'
const barLinkActive =
	':is([data-slot="navigation-menu-list"] > li > :is([aria-current="page"], [aria-current="true"], [data-current-section], :focus-visible))'
const barLinkCurrentSection =
	':is([data-slot="navigation-menu-list"] > li > :is([aria-current="true"], [data-current-section]):not([aria-current="page"]))'
const barLinkNotExact =
	':is([data-slot="navigation-menu-list"] > li > :not([aria-current="page"]))'
const barLinkHover = ':is([data-slot="navigation-menu-list"] > li > :hover)'
const barLinkCurrentLabel =
	':is([data-slot="navigation-menu-list"] > li > [aria-current="page"] > *)'
const fromEnd =
	':is([data-motion="from-end"][data-starting-style], [data-motion="to-end"][data-ending-style])'
const fromStart =
	':is([data-motion="from-start"][data-starting-style], [data-motion="to-start"][data-ending-style])'
const v = (side: string) => `var(--active-item-${side})`

// Token reads stay inside functions called in `stylex.create`.
const spring = (n: number) =>
	Array.from({ length: n }, () => motion.moderateSpringDuration).join(', ')
const springEasing = (n: number) =>
	Array.from({ length: n }, () => motion.moderateSpringEasing).join(', ')
const exit = () => `calc(${motion.moderateExit} * 1s)`
const tint = () => colors.active
const sectionMark = () =>
	stylex.firstThatWorks(brand.mark, brand.primary, colors.foreground)

export const navigationMenuStyles = stylex.create({
	/** UI SDK's root, the `<nav>`: positions the indicator. */
	root: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	/** UI SDK's list: the bar. */
	list: {
		// The sliding hover's box (`highlight`): it is placed among the items.
		position: 'relative',
		display: 'flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		alignItems: { default: 'center', [vertical]: 'stretch' },
		gap: 2,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	/** UI SDK's item: a list item. */
	item: { position: 'relative', listStyle: 'none' },
	/** A trigger: FF's ghost row, muted until hovered or open. */
	trigger: {
		position: 'relative',
		zIndex: 1,
		display: 'flex',
		alignItems: 'center',
		gap: size.buttonGap,
		boxSizing: 'border-box',
		height: size.control,
		paddingInlineStart: size.px,
		paddingInlineEnd: size.itemPx,
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.bg,
		// Hover is the bar's one sliding surface (`highlight`), not a fill here.
		backgroundColor: 'transparent',
		font: 'inherit',
		color: {
			default: colors.mutedForeground,
			[open]: colors.foreground,
			[currentSection]: colors.foreground,
			':focus-visible': colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[open]: colors.foreground,
				[currentSection]: colors.foreground,
				':focus-visible': colors.foreground,
				':hover': colors.foreground,
			},
		},
		// A trigger whose section holds the current page (`data-current-section`):
		// a 2px bottom mark inset to the label (inline-start edge, vertical),
		// separate from `aria-current="page"`. Uses `::before` so `touch.target`'s
		// `::after` stays clear.
		'::before': {
			content: { default: null, [currentSection]: '""' },
			position: 'absolute',
			pointerEvents: 'none',
			insetInlineStart: { default: size.px, [inVertical]: 0 },
			insetInlineEnd: { default: size.itemPx, [inVertical]: 'auto' },
			top: { default: 'auto', [inVertical]: 6 },
			bottom: { default: 0, [inVertical]: 6 },
			width: { default: 'auto', [inVertical]: 2 },
			height: { default: 2, [inVertical]: 'auto' },
			borderRadius: 9999,
			backgroundColor: {
				default: sectionMark(),
				[forced]: 'Highlight',
			},
		},
		cursor: { default: 'pointer', [disabled]: 'default' },
		opacity: { default: null, [disabled]: 0.5 },
		pointerEvents: { default: null, [disabled]: 'none' },
		textDecoration: 'none',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 1,
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** Option-driven current-section look on a trigger (`currentSection: true`). */
	triggerCurrentSection: {
		color: {
			default: colors.foreground,
			[canHover]: colors.foreground,
		},
		'::before': {
			content: '""',
			position: 'absolute',
			pointerEvents: 'none',
			insetInlineStart: { default: size.px, [inVertical]: 0 },
			insetInlineEnd: { default: size.itemPx, [inVertical]: 'auto' },
			top: { default: 'auto', [inVertical]: 6 },
			bottom: { default: 0, [inVertical]: 6 },
			width: { default: 'auto', [inVertical]: 2 },
			height: { default: 2, [inVertical]: 'auto' },
			borderRadius: 9999,
			backgroundColor: {
				default: sectionMark(),
				[forced]: 'Highlight',
			},
		},
	},
	/** The trigger's chevron: points down, turns over while open. */
	chevron: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		strokeWidth: 1.5,
		rotate: { default: '0deg', ':is([data-open] > *)': '180deg' },
		transitionProperty: { default: 'rotate', [reduced]: 'none' },
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/**
	 * Hover: one surface sliding between the bar's triggers and links, and one
	 * between a panel's links, on the `fast` spring (`attachFluidHover` on the
	 * list and on each panel), under them.
	 */
	highlight: { zIndex: 0, borderRadius: shape.bg },
	/** UI SDK's indicator: the soft pill under the open trigger. */
	indicator: {
		position: 'absolute',
		zIndex: 0,
		left: v('left'),
		top: v('top'),
		width: v('width'),
		height: v('height'),
		borderRadius: shape.bg,
		backgroundColor: { default: tint(), [forced]: 'Highlight' },
		pointerEvents: 'none',
		opacity: { default: 0, ':is([data-visible])': 1 },
		transitionProperty: {
			default: 'left, top, width, height, opacity',
			[reduced]: 'opacity',
		},
		transitionDuration: `${spring(4)}, ${motion.colorFade}`,
		transitionTimingFunction: `${springEasing(4)}, ${tailwindEase}`,
	},
	/** UI SDK's viewport: the shared popup surface that follows the open panel. */
	viewport: {
		// UI SDK's `--available-height` does not inherit: copied here so the
		// panel inside can cap its height to it (Styling, "Contents in the
		// Viewport").
		'--panel-height': 'var(--available-height)',
		zIndex: zIndex.popup,
		position: 'relative',
		boxSizing: 'border-box',
		width: 'var(--viewport-width)',
		height: 'var(--viewport-height)',
		overflow: 'hidden',
		borderRadius: shape.container,
		outlineStyle: { default: null, [forced]: 'solid' },
		outlineWidth: { default: null, [forced]: 1 },
		transformOrigin: 'var(--transform-origin, top)',
		opacity: { default: 1, [hidden]: 0 },
		scale: { default: 1, [hidden]: { default: 0.96, [reduced]: 1 } },
		transitionProperty: {
			default: 'width, height, left, top, opacity, scale',
			[reduced]: 'opacity',
		},
		transitionDuration: {
			default: spring(6),
			[exiting]: exit(),
		},
		transitionTimingFunction: {
			default: springEasing(6),
			[exiting]: 'ease-out',
		},
	},
	/**
	 * UI SDK's content: the panel. In the viewport it sits at its corner with its
	 * own width and slides with `data-motion`; without a viewport it is its own
	 * popup on the surface.
	 */
	content: {
		boxSizing: 'border-box',
		// Positioned either way: the sliding hover is placed among its links.
		position: { default: 'relative', [inViewport]: 'absolute' },
		top: { default: null, [inViewport]: 0 },
		insetInlineStart: { default: null, [inViewport]: 0 },
		// The panel sizes to its body (`body` holds the 560px default), so an
		// app's body styles can widen it, never past the window.
		width: 'max-content',
		maxWidth: 'calc(100vw - 32px)',
		// A long panel stops at the space UI SDK measured and its body scrolls
		// in the ScrollArea inside (`scrollRoot`, `scrollViewport`): its own
		// `--available-height` without a viewport, the viewport's copy in one.
		maxHeight: 'var(--available-height, var(--panel-height))',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		zIndex: { default: zIndex.popup, [inViewport]: null },
		borderRadius: { default: shape.container, [inViewport]: null },
		textAlign: 'start',
		whiteSpace: 'normal',
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the panel takes focus only from script; its links ring themselves (`link`)
		outline: 'none',
		opacity: { default: 1, [hidden]: 0 },
		translate: {
			default: '0 0',
			[fromEnd]: { default: '48px 0', [rtl]: '-48px 0', [reduced]: '0 0' },
			[fromStart]: { default: '-48px 0', [rtl]: '48px 0', [reduced]: '0 0' },
		},
		transitionProperty: { default: 'opacity, translate', [reduced]: 'opacity' },
		transitionDuration: { default: spring(2), [exiting]: exit() },
		transitionTimingFunction: {
			default: springEasing(2),
			[exiting]: 'ease-out',
		},
	},
	/**
	 * The panel's ScrollArea, its only child: the panel's max height passes
	 * down with `max-height: inherit` (UI SDK's variables do not inherit).
	 */
	scrollRoot: {
		borderRadius: 'inherit',
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 'auto',
		maxHeight: 'inherit',
	},
	scrollViewport: { height: 'auto', maxHeight: 'inherit' },
	/**
	 * What scrolls: the links, edge to edge (each row carries its own
	 * padding). Positioned, since the sliding hover is placed among them. Its
	 * width is the panel's: 560px at most by default, which an app's
	 * `NavigationMenuContent` styles override to widen the panel.
	 */
	body: {
		position: 'relative',
		boxSizing: 'border-box',
		maxWidth: 'min(560px, calc(100vw - 32px))',
	},
	/** A panel's list of links: a column, two columns with `columns`. */
	links: {
		display: 'grid',
		gridTemplateColumns: '1fr',
		gap: 2,
		margin: 0,
		padding: 0,
		listStyle: 'none',
		width: 280,
	},
	linksColumns: { gridTemplateColumns: '1fr 1fr', width: 520 },
	/** A link row: a glyph, the label and an optional description. */
	link: {
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: { default: '1fr', ':is([data-has-icon])': 'auto 1fr' },
		columnGap: size.gap,
		alignItems: { default: 'start', [barLink]: 'center' },
		boxSizing: 'border-box',
		// In the bar: a trigger's height and padding.
		height: { default: null, [barLink]: size.control },
		paddingBlock: { default: size.itemPx, [barLink]: 0 },
		paddingInline: size.px,
		borderRadius: shape.bg,
		color: {
			default: colors.foreground,
			[barLink]: colors.mutedForeground,
			[barLinkActive]: colors.foreground,
			[canHover]: {
				default: colors.foreground,
				[barLink]: colors.mutedForeground,
				[barLinkActive]: colors.foreground,
				[barLinkHover]: colors.foreground,
			},
		},
		textDecoration: 'none',
		// Hover is the sliding surface of the bar or the panel (`highlight`).
		backgroundColor: {
			default: 'transparent',
			':is([aria-current="page"])': tint(),
		},
		// A bar link whose section holds the current page (`data-current-section`,
		// not the exact-match `aria-current="page"`): the same 2px mark as a
		// current-section trigger.
		'::before': {
			content: { default: null, [barLinkCurrentSection]: '""' },
			position: 'absolute',
			pointerEvents: 'none',
			insetInlineStart: { default: size.px, [inVertical]: 0 },
			insetInlineEnd: { default: size.px, [inVertical]: 'auto' },
			top: { default: 'auto', [inVertical]: 6 },
			bottom: { default: 0, [inVertical]: 6 },
			width: { default: 'auto', [inVertical]: 2 },
			height: { default: 2, [inVertical]: 'auto' },
			borderRadius: 9999,
			backgroundColor: {
				default: sectionMark(),
				[forced]: 'Highlight',
			},
		},
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 0,
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** Option-driven current-section look on a bar link (`currentSection: true`). */
	linkCurrentSection: {
		color: {
			default: colors.foreground,
			[barLink]: colors.foreground,
			[canHover]: {
				default: colors.foreground,
				[barLink]: colors.foreground,
			},
		},
		'::before': {
			content: { default: null, [barLinkNotExact]: '""' },
			position: 'absolute',
			pointerEvents: 'none',
			insetInlineStart: { default: size.px, [inVertical]: 0 },
			insetInlineEnd: { default: size.px, [inVertical]: 'auto' },
			top: { default: 'auto', [inVertical]: 6 },
			bottom: { default: 0, [inVertical]: 6 },
			width: { default: 'auto', [inVertical]: 2 },
			height: { default: 2, [inVertical]: 'auto' },
			borderRadius: 9999,
			backgroundColor: {
				default: sectionMark(),
				[forced]: 'Highlight',
			},
		},
	},
	/** UI SDK's `NavigationMenuLinkIcon`. */
	linkIcon: {
		gridRow: 'span 2',
		display: 'flex',
		paddingTop: 2,
		color: colors.mutedForeground,
	},
	glyph: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: 1.5,
	},
	linkLabel: {
		gridColumnStart: { default: 'auto', ':is([data-has-icon] > *)': '2' },
		fontVariationSettings: {
			default: font.normal,
			':is([aria-current="page"] > *)': font.semibold,
			// A current link in the bar keeps a trigger's weight; its tint marks it.
			[barLinkCurrentLabel]: font.normal,
		},
	},
	linkDescription: {
		gridColumnStart: { default: 'auto', ':is([data-has-icon] > *)': '2' },
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
})
