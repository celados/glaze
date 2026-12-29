import * as stylex from '@stylexjs/stylex'

import { scrollFade } from './scroll-fade.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Fluid Functionalism Tabs (registry/radix/tabs.tsx) and the Glaze `underline`
// variant on UI SDK's Tabs (docs/ui-sdk-migration/dom-contract.md#tabs).
//
// Every state is a selector on UI SDK's attributes (`data-selected`,
// `data-disabled`, `data-orientation`, `data-activation-direction`) and
// pseudo-classes, and every change is a CSS transition:
// - the selected indicator is UI SDK's `TabsIndicator`, placed by the
//   `--active-tab-*` variables UI SDK measures from the list, travelling on the
//   `moderate` spring (the generated `linear()` tokens); its first placement
//   (`data-activation-direction="none"`) does not travel;
// - the hover pill is one surface sliding between the tabs (`attachFluidHover`,
//   FF's pill on the `fast` spring), the `highlight` part;
// - the keyboard focus ring is each tab's own outline on `:focus-visible`;
// - `activeLabel` labels open and close on the `fast` spring (a grid track from
//   `0fr` to `1fr`).
// Preflight's button reset, `font-family` and `svg { display: block }` are
// stated here because Glaze consumers do not load it. `stylex.when.*` compiles
// only inline, inside `stylex.create`, so each condition is a plain string.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// Hover reacts to a mouse, never to a touch.
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
// Forced colors drop backgrounds and box-shadow: the indicator and the ring
// become system-colored outlines and borders.
const forced = '@media (forced-colors: active)'
// UI SDK publishes `data-orientation` on every part.
const vertical = ':is([data-orientation="vertical"])'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list under
// Glaze's targets, which a `dir="rtl"` attribute never matches.
const rtl = ':is([dir="rtl"] *)'
// A tab's states, read by the parts inside it (literals: the hover lint reads
// them).
const inSelected = ':is([data-slot="tabs-tab"][data-selected] *)'
const inHovered = ':is([data-slot="tabs-tab"]:not([data-disabled]):hover *)'
const inFocused = ':is([data-slot="tabs-tab"]:focus-visible *)'
// Token reads stay inside functions called in `stylex.create`, so the vars
// module is not kept in the runtime JS.
const travelProperties = 'left, top, width, height, opacity'
const travelDuration = () =>
	`${motion.moderateSpringDuration}, ${motion.moderateSpringDuration}, ${motion.moderateSpringDuration}, ${motion.moderateSpringDuration}, ${motion.colorFade}`
const travelEasing = () =>
	`${motion.moderateSpringEasing}, ${motion.moderateSpringEasing}, ${motion.moderateSpringEasing}, ${motion.moderateSpringEasing}, ${tailwindEase}`

export const tabsStyles = stylex.create({
	/**
	 * UI SDK's root. Subtle and horizontal it is `display: contents` (FF renders
	 * the list as the root element, so the list and panels sit in the parent's
	 * flow); vertical, it puts the list beside the panels.
	 */
	root: {
		display: { default: null, [vertical]: 'flex' },
		alignItems: { default: null, [vertical]: 'flex-start' },
		gap: { default: null, [vertical]: 16 },
	},
	rootSubtle: {
		display: { default: 'contents', [vertical]: 'flex' },
	},
	/**
	 * The tablist: a row (a column, vertical) that scrolls sideways when it
	 * overflows. -4px margins with 4px padding give the 2px-outset focus ring
	 * room inside the scroller; the max width allows for the negative margins.
	 */
	list: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		flexDirection: { default: null, [vertical]: 'column' },
		alignItems: { default: 'center', [vertical]: 'stretch' },
		gap: 2,
		userSelect: 'none',
		overflowX: { default: 'auto', [vertical]: 'visible' },
		maxWidth: { default: 'calc(100% + 8px)', [vertical]: 'none' },
		flexShrink: { default: null, [vertical]: 0 },
		scrollbarWidth: 'none',
		'::-webkit-scrollbar': { display: 'none' },
		marginInline: -4,
		marginBlock: -4,
		paddingInline: 4,
		paddingBlock: 4,
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	/**
	 * Underline: a 1px hairline under the tabs (down the start edge, vertical),
	 * drawn on the content box so it spans the list and the bar can cover it.
	 */
	listUnderline: {
		maxWidth: 'none',
		backgroundImage: `linear-gradient(${colors.border}, ${colors.border})`,
		backgroundRepeat: 'no-repeat',
		backgroundPosition: {
			default: 'left bottom',
			[vertical]: 'left top',
			[rtl]: { default: 'left bottom', [vertical]: 'right top' },
		},
		backgroundSize: { default: '100% 1px', [vertical]: '1px 100%' },
		backgroundOrigin: 'content-box',
		backgroundClip: 'content-box',
		'@media (forced-colors: active)': {
			backgroundImage: 'linear-gradient(CanvasText, CanvasText)',
		},
	},
	/** Compact edge fade on an overflowing horizontal tablist. */
	fadeSize: { [scrollFade.size]: '32px' },
	/** A tab: a transparent cell over the indicator. */
	tab: {
		position: 'relative',
		zIndex: 1,
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		boxSizing: 'border-box',
		height: size.control,
		paddingInline: size.px,
		borderRadius: shape.bg,
		cursor: 'pointer',
		backgroundColor: 'transparent',
		borderWidth: 0,
		margin: 0,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: {
			default: brand.focusRing,
			[forced]: 'Highlight',
		},
		outlineOffset: 1,
		font: 'inherit',
		color: 'inherit',
		textAlign: 'start',
		// A tab rendered as a link (route tabs).
		textDecoration: 'none',
		opacity: { default: null, ':is([data-disabled])': 0.5 },
		pointerEvents: { default: null, ':is([data-disabled])': 'none' },
	},
	/** Subtle: the icon and the label 8px apart (not with a collapsing label). */
	tabGap: { gap: size.gap },
	/**
	 * The hover pill: one surface (`attachFluidHover`) that slides between the
	 * tabs on the `fast` spring, under the indicator; never on the selected tab.
	 */
	highlight: {
		zIndex: 0,
		borderRadius: shape.bg,
		boxSizing: 'border-box',
		backgroundClip: 'padding-box',
		borderStyle: 'solid',
		borderColor: 'transparent',
		borderWidth: 0,
	},
	/** Subtle: the hover pill is the selected tint at 40%. */
	highlightSubtle: {
		backgroundColor: 'transparent',
		'::before': {
			content: '""',
			position: 'absolute',
			inset: 0,
			borderRadius: 'inherit',
			backgroundColor: colors.active,
			opacity: 0.4,
		},
	},
	/**
	 * Underline: the control height plus 4px above and below; the hover pill sits
	 * on the control height, the bar under it with a 2px gap. Vertical, the tabs
	 * stack with no room for a bar under each.
	 */
	tabUnderline: {
		gap: size.gap,
		height: {
			default: `calc(${size.control} + 8px)`,
			[vertical]: size.control,
		},
	},
	/**
	 * Underline: the hover pill sits on the control height (a transparent 4px
	 * border above and below clips it), the bar under it with a 2px gap.
	 */
	highlightUnderline: {
		backgroundColor: colors.hover,
		borderTopWidth: { default: 4, [vertical]: 0 },
		borderBottomWidth: { default: 4, [vertical]: 0 },
	},
	/**
	 * UI SDK's `TabsIndicator`: the box of the selected tab, from the
	 * `--active-tab-*` variables, moving on the `moderate` spring. Instant on its
	 * first placement and under reduced motion.
	 */
	indicator: {
		position: 'absolute',
		zIndex: 0,
		pointerEvents: 'none',
		boxSizing: 'border-box',
		left: 'var(--active-tab-left)',
		top: 'var(--active-tab-top)',
		width: 'var(--active-tab-width)',
		height: 'var(--active-tab-height)',
		opacity: 1,
		transitionProperty: { default: travelProperties, [reduced]: 'opacity' },
		transitionDuration: travelDuration(),
		transitionTimingFunction: travelEasing(),
	},
	/** Subtle: the selected tint, the tab's own pill shape. */
	indicatorSubtle: {
		backgroundColor: colors.active,
		borderRadius: shape.bg,
		// Forced colors drop the tint: an outline in the system highlight marks
		// the selection instead.
		outlineStyle: { default: null, [forced]: 'solid' },
		outlineWidth: { default: null, [forced]: 2 },
		outlineColor: { default: null, [forced]: 'Highlight' },
		outlineOffset: { default: null, [forced]: -2 },
	},
	/**
	 * Underline: the box's 2px bottom border, clipped to the tab's content (inset
	 * by its padding), is the bar; vertical, the bar is the start border, the
	 * tab's full height.
	 */
	indicatorUnderline: {
		borderStyle: 'solid',
		borderWidth: 0,
		borderBottomWidth: { default: 2, [vertical]: 0 },
		borderInlineStartWidth: { default: 0, [vertical]: 2 },
		borderColor: {
			default: stylex.firstThatWorks(
				brand.mark,
				brand.primary,
				colors.foreground,
			),
			[forced]: 'Highlight',
		},
		clipPath: { default: `inset(0 ${size.px})`, [vertical]: 'none' },
	},
	/** The leading icon (UI SDK's `TabsTabIcon`, out of the accessible name). */
	icon: {
		display: 'flex',
		flexShrink: 0,
	},
	/** The glyph: muted, foreground and stroke 2 on hover, focus or selection. */
	glyph: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[inSelected]: 2,
			[inFocused]: 2,
			[canHover]: {
				default: 1.5,
				[inSelected]: 2,
				[inFocused]: 2,
				[inHovered]: 2,
			},
		},
		color: {
			default: colors.mutedForeground,
			[inSelected]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inSelected]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
		},
		transitionProperty: 'color, stroke-width',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * The label: an invisible semibold copy reserves the bold width, so a tab
	 * does not widen when it is selected and the indicator does not jump.
	 */
	labelCell: {
		display: 'inline-grid',
		whiteSpace: 'nowrap',
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	stack: { gridColumnStart: 1, gridRowStart: 1 },
	trim: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	label: {
		color: {
			default: colors.mutedForeground,
			[inSelected]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inSelected]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
		},
		fontVariationSettings: {
			default: font.normal,
			[inSelected]: font.semibold,
		},
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * `activeLabel`: the label beside a tab's icon opens only on the selected
	 * tab. A grid track from `0fr` to `1fr` animates its measured width in CSS,
	 * with the icon-to-label gap and the opacity, on the `fast` spring. The
	 * collapsed text stays in the accessibility tree: it still names the tab.
	 */
	collapse: {
		display: 'grid',
		gridTemplateColumns: { default: '0fr', [inSelected]: '1fr' },
		marginInlineStart: { default: 0, [inSelected]: size.labelGap },
		opacity: { default: 0, [inSelected]: 1 },
		transitionProperty: {
			default: 'grid-template-columns, margin-inline-start, opacity',
			[reduced]: 'opacity',
		},
		transitionDuration: `${motion.fastSpringDuration}, ${motion.fastSpringDuration}, 60ms`,
		transitionTimingFunction: `${motion.fastSpringEasing}, ${motion.fastSpringEasing}, ${tailwindEase}`,
	},
	collapseInner: { minWidth: 0, overflow: 'hidden' },
	/** A panel: no outer spacing; the keyboard can focus it (UI SDK decides). */
	panel: {
		flexGrow: { default: null, [vertical]: 1 },
		minWidth: { default: null, [vertical]: 0 },
		borderRadius: shape.item,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 0,
	},
})
