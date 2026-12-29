import {
	brand,
	colors,
	font,
	shadows,
	shape,
	motion,
	size,
	surfaces,
	zIndex,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import {
	dividerVars,
	groupActionMarker,
	headerMarker,
	peekStripMarker,
	railMarker,
	shellMarker,
} from './markers.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Fluid Functionalism sidebar (registry/default/sidebar-core.tsx and
// registry/radix/sidebar.tsx): the provider, the desktop shell, the rail, the
// trigger, the inset and the group family. The menu rows are
// sidebar-menu.stylex.ts. Tailwind preflight is stated where it matters here
// (button resets, `ul` resets): Glaze consumers do not load it.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const full = 'calc(infinity * 1px)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'

const bareButton = {
	margin: 0,
	padding: 0,
	borderWidth: 0,
	borderStyle: 'solid',
	backgroundColor: 'transparent',
	color: 'inherit',
	font: 'inherit',
	letterSpacing: 'inherit',
	textAlign: 'left',
} as const

// Crossing the drawer breakpoint DISSOLVES the desktop rail instead of snapping
// it away: opacity fades while `display` rides the same transition with
// allow-discrete, so none applies only once the fade lands (and @starting-style
// fades it back in when the window grows). Tailwind's `max-md`/`md` are
// `width < 48rem` / `width >= 48rem`.
const insetShell = ':is([data-variant="inset"])'
// The rail's side keeps no margin (the rail is the gap) while the sidebar is
// there (expanded, or collapsed to its icon rail); collapsed away
// (`data-collapsible="offcanvas"`), the card restores it so the insets stay
// symmetric. The two states are exclusive selectors: StyleX does not order
// conflicting `when` rules by source.
const flushLeft =
	':is([data-variant="inset"][data-side="left"]:not([data-collapsible="offcanvas"]))'
const gapLeft =
	':is([data-variant="inset"]:not([data-side="left"]:not([data-collapsible="offcanvas"])))'
const flushRight =
	':is([data-variant="inset"][data-side="right"]:not([data-collapsible="offcanvas"]))'
const gapRight =
	':is([data-variant="inset"]:not([data-side="right"]:not([data-collapsible="offcanvas"])))'
const foreground25 = () =>
	`color-mix(in oklab, ${colors.foreground} 25%, transparent)`
// The server-rendered rail is there on first paint and must not fade in with it:
// `@starting-style` and the durations only join after hydration (`bpFade*`);
// before it, the bare `bpHidden*` rules hide the rail below the breakpoint.
const hidden = (query: string) => ({
	display: { default: null, [`@media (width < ${query})`]: 'none' },
	opacity: { default: null, [`@media (width < ${query})`]: 0 },
})
const dissolve = (query: string) => ({
	display: { default: null, [`@media (width < ${query})`]: 'none' },
	opacity: {
		default: null,
		[`@media (width < ${query})`]: 0,
		[`@media (width >= ${query})`]: { default: null, '@starting-style': 0 },
	},
	transitionDuration: {
		default: null,
		[`@media (width < ${query})`]: '160ms',
		[`@media (width >= ${query})`]: '240ms',
	},
})

// The inset card is a desktop frame: below the drawer breakpoint the shell is
// hidden (`bpHidden*`/`bpFade*`) and the inset is the plain full-bleed main.
// Each card rule is the `inset` rule gated on the width the shell shows at; the
// later style replaces each property whole.
const card = (query: string) => ({
	backgroundColor: {
		default: colors.background,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: surfaces.surface2,
		},
	},
	boxShadow: {
		default: null,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: shadows.shadow2,
		},
	},
	borderRadius: {
		default: null,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: shape.container,
		},
	},
	marginTop: {
		default: null,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: 8,
		},
	},
	marginBottom: {
		default: null,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: 8,
		},
	},
	marginLeft: {
		default: null,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(gapLeft, shellMarker)]: 8,
			[stylex.when.siblingBefore(flushLeft, shellMarker)]: 0,
		},
	},
	marginRight: {
		default: null,
		[`@media (width >= ${query})`]: {
			default: null,
			[stylex.when.siblingBefore(gapRight, shellMarker)]: 8,
			[stylex.when.siblingBefore(flushRight, shellMarker)]: 0,
		},
	},
})

export const sidebarStyles = stylex.create({
	provider: {
		position: 'relative',
		display: 'flex',
		minHeight: '100svh',
		width: '100%',
	},
	// Flex order (not DOM order) decides the side.
	shell: {
		flexShrink: 0,
		position: 'sticky',
		top: 0,
		height: '100svh',
	},
	// Joins after hydration, with the `bpFade*` rules.
	shellFade: {
		transitionProperty: {
			default: 'opacity, display',
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		transitionTimingFunction: 'ease-out',
		transitionBehavior: 'allow-discrete',
	},
	shellClip: { overflow: 'hidden' },
	shellPeek: { zIndex: zIndex.sticky },
	shellRight: { order: 9999 },
	shellInset: { [dividerVars.inset]: '8px' },
	// The mobile sheet's scroll region hugs the rows' 8px gutter.
	dividerInset: { [dividerVars.inset]: '8px' },
	// Non-standard breakpoints hide through JS (no dissolve).
	shellHidden: { display: 'none' },
	bpHidden640: hidden('40rem'),
	bpHidden768: hidden('48rem'),
	bpHidden1024: hidden('64rem'),
	bpHidden1280: hidden('80rem'),
	bpFade640: dissolve('40rem'),
	bpFade768: dissolve('48rem'),
	bpFade1024: dissolve('64rem'),
	bpFade1280: dissolve('80rem'),

	panel: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		display: 'flex',
		height: '100%',
		flexDirection: 'column',
	},
	panelLeft: { left: 0 },
	panelRight: { right: 0 },
	// Icon rail: the panel follows the shell's animated width instead of sliding
	// out under its clip, so the rows' leading glyphs stay put.
	panelFill: { width: '100%' },
	panelFloating: { padding: 8 },
	panelInset: { paddingBlock: 8 },
	// The part the children sit in.
	body: {
		display: 'flex',
		height: '100%',
		width: '100%',
		minHeight: 0,
		flexDirection: 'column',
	},
	bodyFloating: { borderRadius: shape.container },
	borderRight: {
		borderRightWidth: 1,
		borderRightStyle: 'solid',
		borderRightColor: colors.border,
	},
	borderLeft: {
		borderLeftWidth: 1,
		borderLeftStyle: 'solid',
		borderLeftColor: colors.border,
	},

	// Static (collapsible none) desktop column.
	staticColumn: {
		position: 'sticky',
		top: 0,
		display: 'flex',
		height: '100svh',
		flexShrink: 0,
		flexDirection: 'column',
	},

	// Collapsed-peek: the edge strip and the floating card.
	peekStrip: {
		...bareButton,
		position: 'absolute',
		top: 0,
		bottom: 0,
		zIndex: 40,
		width: 12,
		cursor: 'pointer',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- peekLine becomes visible via ancestor :focus-visible of peekStripMarker
		outline: 'none',
	},
	peekStripLeft: { left: 0 },
	peekStripRight: { right: 0 },
	peekLine: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		width: 1,
		backgroundColor: colors.border,
		opacity: {
			default: 0,
			[stylex.when.ancestor(':hover', peekStripMarker)]: {
				default: null,
				[canHover]: 1,
			},
			[stylex.when.ancestor(':focus-visible', peekStripMarker)]: 1,
		},
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	peekCard: {
		position: 'absolute',
		top: 8,
		bottom: 8,
		zIndex: 50,
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		borderRadius: shape.container,
	},
	peekCardLeft: { left: 0 },
	peekCardRight: { right: 0 },
	peekCardFloatingLeft: { left: 8 },
	peekCardFloatingRight: { right: 8 },

	// Mobile sheet.
	scrim: {
		position: 'fixed',
		inset: 0,
		zIndex: zIndex.scrim,
		backgroundColor: colors.scrim,
	},
	sheet: {
		position: 'fixed',
		top: 0,
		bottom: 0,
		zIndex: zIndex.modal,
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- dialog content, tabIndex=-1 programmatic focus only
		outline: 'none',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	// FF's --sidebar-width-mobile: the provider's `widthMobile`, given directly
	// since the drawer renders outside the provider's element.
	sheetWidth: (width: string) => ({ width, maxWidth: '100vw' }),
	sheetLeft: { left: 0 },
	sheetRight: { right: 0 },
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clip: 'rect(0, 0, 0, 0)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},

	// `scroll-divider`: the hairlines ride the parent's pseudo-elements (the mask
	// of the scroller would erase them at the edge they belong on).
	scrollDivider: {
		position: 'relative',
		'::before': {
			content: '""',
			position: 'absolute',
			top: 0,
			left: dividerVars.inset,
			right: dividerVars.inset,
			height: 1,
			backgroundColor: colors.border,
			pointerEvents: 'none',
			zIndex: 1,
			opacity: 'var(--sd-start, 0)',
			willChange: 'opacity',
		},
		'::after': {
			content: '""',
			position: 'absolute',
			bottom: 0,
			left: dividerVars.inset,
			right: dividerVars.inset,
			height: 1,
			backgroundColor: colors.border,
			pointerEvents: 'none',
			zIndex: 1,
			opacity: 'var(--sd-end, 0)',
			willChange: 'opacity',
		},
	},
	// `scroll-fade`: dissolve toward the edges that have more to scroll.
	scrollFade: {
		maskImage:
			'linear-gradient(to bottom, rgba(0, 0, 0, var(--sf-start, 1)) 0, #000 48px, #000 calc(100% - 48px), rgba(0, 0, 0, var(--sf-end, 1)) 100%)',
	},
	// Content region (ScrollArea or native scroller in the sheet).
	content: {
		display: 'flex',
		minHeight: 0,
		width: '100%',
		flexDirection: 'column',
		flex: '1 1 0%',
	},
	// The ScrollArea sizer, forced back to a plain shrinkable block.
	contentBlock: { display: 'block', minWidth: 0 },
	contentInner: {
		display: 'flex',
		width: '100%',
		minWidth: 0,
		flexDirection: 'column',
	},

	// Rail.
	rail: {
		...bareButton,
		position: 'absolute',
		top: 0,
		bottom: 0,
		zIndex: 20,
		width: 8,
		cursor: 'col-resize',
		touchAction: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- rail button has tabindex=-1; pointer-only affordance
		outline: 'none',
	},
	railLeft: { right: 0 },
	railRight: { left: 0 },
	railFloatingLeft: { right: 4 },
	railFloatingRight: { left: 4 },
	railLine: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		width: 1,
		backgroundColor: {
			default: 'transparent',
			[stylex.when.ancestor(':hover', railMarker)]: {
				default: null,
				[canHover]: foreground25(),
			},
		},
		transitionProperty: 'color, background-color',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// A pinned tooltip brightens it too, so the spotlight reads as the hover it
	// stands in for.
	railLineOn: { backgroundColor: foreground25() },
	railLineLeft: { right: 0 },
	railLineRight: { left: 0 },
	railLineFloatingLeft: { right: 3.5 },
	railLineFloatingRight: { left: 3.5 },
	railLineInset: { top: 8, bottom: 8 },
	// Cards are vertically inset and rounded: the hairline hugs the card's
	// straight run, transparent through the container radius and fading in over
	// 24px past it (mirrored at the bottom): 12px rounded, 24px pill, 1px sharp.
	railLineFade: {
		maskImage:
			'linear-gradient(to bottom, transparent var(--rail-fade-start), black var(--rail-fade-end), black calc(100% - var(--rail-fade-end)), transparent calc(100% - var(--rail-fade-start)))',
		'--rail-fade-start': shape.container,
		'--rail-fade-end': `calc(${shape.container} + 24px)`,
	},

	kbd: {
		display: 'flex',
		height: 16,
		minWidth: 16,
		marginBlock: -4,
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		borderRadius: shape.mark,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.background} 30%, transparent)`,
		paddingInline: 4,
		fontFamily: font.sans,
		// Preflight resets `kbd`'s variation settings: it does not inherit the
		// tooltip's weight.
		fontVariationSettings: 'normal',
		// FF's micro-compact role (10/12), at either density, in full ink.
		fontSize: 10,
		lineHeight: '12px',
		color: colors.background,
	},
	trim: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	tipRow: { display: 'flex', alignItems: 'center', gap: 6 },
	tipColumn: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 8,
	},
	semibold: { fontVariationSettings: font.semibold },

	// Inset: the card the page becomes beside an `inset` sidebar. FF reads the
	// shell's variant, side and state through `peer-data-[...]`.
	inset: {
		position: 'relative',
		display: 'flex',
		minHeight: 0,
		width: '100%',
		minWidth: 0,
		flex: '1 1 0%',
		flexDirection: 'column',
		transitionProperty: 'margin',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		backgroundColor: {
			default: colors.background,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: surfaces.surface2,
		},
		boxShadow: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: shadows.shadow2,
		},
		borderRadius: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: shape.container,
		},
		marginTop: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: 8,
		},
		marginBottom: {
			default: null,
			[stylex.when.siblingBefore(insetShell, shellMarker)]: 8,
		},
		marginLeft: {
			default: null,
			[stylex.when.siblingBefore(gapLeft, shellMarker)]: 8,
			[stylex.when.siblingBefore(flushLeft, shellMarker)]: 0,
		},
		marginRight: {
			default: null,
			[stylex.when.siblingBefore(gapRight, shellMarker)]: 8,
			[stylex.when.siblingBefore(flushRight, shellMarker)]: 0,
		},
	},
	// The card at and above a standard drawer breakpoint only (pure CSS, so the
	// server-rendered page is right on first paint). `inset` keeps its ungated
	// rules for non-standard breakpoints.
	insetCard640: card('40rem'),
	insetCard768: card('48rem'),
	insetCard1024: card('64rem'),
	insetCard1280: card('80rem'),
	// Non-standard breakpoints: the shell hides through JS (`shellHidden`), so
	// the card drops through JS too.
	insetPlain: {
		backgroundColor: colors.background,
		boxShadow: null,
		borderRadius: null,
		marginTop: null,
		marginBottom: null,
		marginLeft: null,
		marginRight: null,
	},

	input: {
		width: '100%',
		boxSizing: 'border-box',
		margin: 0,
		borderWidth: 0,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklab, ${colors.muted} 50%, transparent)`,
			},
			':focus': colors.card,
		},
		paddingInline: 12,
		paddingBlock: 0,
		color: colors.foreground,
		font: 'inherit',
		fontFamily: font.sans,
		lineHeight: size.bodyLine,
		fontSize: size.text,
		height: size.navRow,
		outline: 'none',
		boxShadow: {
			default: '0 0 0 1px transparent',
			':hover': { default: null, [canHover]: `0 0 0 1px ${colors.border}` },
			':focus': `0 0 0 1px ${colors.border}`,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		borderRadius: shape.input,
		'::placeholder': { color: colors.mutedForeground },
	},

	header: {
		display: 'flex',
		flexShrink: 0,
		flexDirection: 'column',
		gap: 8,
		padding: 8,
	},
	footer: {
		marginTop: 'auto',
		display: 'flex',
		flexShrink: 0,
		flexDirection: 'column',
		gap: 8,
		padding: 8,
	},
	separator: {
		marginInline: 8,
		height: 1,
		flexShrink: 0,
		backgroundColor: colors.border,
	},

	// Icon rail: wide parts (group labels and actions, the search input) give up
	// their paint and hit-testing but keep their box, so no row moves vertically
	// while the column narrows. `visibility` also drops them from the tab order
	// and the accessibility tree.
	railHidden: {
		opacity: 0,
		visibility: 'hidden',
		pointerEvents: 'none',
	},

	// Groups.
	group: {
		position: 'relative',
		display: 'flex',
		width: '100%',
		minWidth: 0,
		flexDirection: 'column',
		padding: 8,
	},
	headerRow: { width: '100%' },
	// The collapsible group's panel (UI SDK's CollapsiblePanel): its measured
	// height on the moderate spring in, the moderate exit tween out. It clips
	// with a 2px margin, so the rows' focus rings are never shaved.
	groupPanel: {
		display: 'flex',
		width: '100%',
		minWidth: 0,
		flexDirection: 'column',
		height: {
			default: 'var(--collapsible-panel-height)',
			':is([data-starting-style], [data-ending-style])': 0,
		},
		overflow: 'clip',
		overflowClipMargin: 2,
		transitionProperty: 'height',
		transitionDuration: {
			default: motion.moderateSpringDuration,
			':is([data-ending-style])': `calc(${motion.moderateExit} * 1s)`,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: {
			default: motion.moderateSpringEasing,
			':is([data-ending-style])': 'ease-out',
		},
	},
	groupContent: { width: '100%' },
	label: {
		display: 'flex',
		height: 32,
		flexShrink: 0,
		alignItems: 'center',
		gap: 8,
		paddingInline: 8,
		color: colors.mutedForeground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- collapsible toggle composes labelToggle :focus-visible ring; plain div inert
		outline: 'none',
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	labelToggle: {
		...bareButton,
		width: '100%',
		cursor: 'pointer',
		userSelect: 'none',
		boxSizing: 'border-box',
		color: colors.mutedForeground,
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		borderRadius: shape.item,
		paddingRight: 'var(--group-actions-pad, 8px)',
	},
	labelText: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	chevronBox: {
		marginLeft: 'auto',
		display: 'flex',
		height: 24,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden',
	},
	chevronRest: { width: 0, opacity: 0 },
	chevronShown: { width: 24, opacity: 1 },
	chevronReveal: {
		width: {
			default: 24,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', headerMarker)]: 24,
				[stylex.when.ancestor(':focus-within', headerMarker)]: 24,
				[stylex.when.ancestor(
					':has([data-sidebar="group-action"]:is([data-open], [aria-expanded="true"]))',
					headerMarker,
				)]: 24,
			},
		},
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', headerMarker)]: 1,
				[stylex.when.ancestor(':focus-within', headerMarker)]: 1,
				[stylex.when.ancestor(
					':has([data-sidebar="group-action"]:is([data-open], [aria-expanded="true"]))',
					headerMarker,
				)]: 1,
			},
		},
	},
	chevronTurn: { display: 'inline-flex' },
	chevronIcon: {
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		display: 'block',
	},

	groupAction: {
		...bareButton,
		display: 'flex',
		width: 24,
		height: 24,
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		outline: 'none',
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		borderRadius: shape.item,
		cursor: 'pointer',
	},
	groupActionAbsolute: { position: 'absolute', right: 14, top: 12 },
	groupActionCluster: { position: 'relative' },
	groupActions: {
		position: 'absolute',
		right: 14,
		top: 8,
		zIndex: 10,
		display: 'flex',
		height: 32,
		alignItems: 'center',
		gap: 4,
	},
	// The glyph of an action: one icon size across the sidebar, 1.5 stroke,
	// thickening to 2 on hover (Button's icon-only treatment).
	actionIcon: {
		flexShrink: 0,
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', groupActionMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
})

export { full, tailwindEase }
