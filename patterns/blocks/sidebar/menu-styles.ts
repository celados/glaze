import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import {
	itemMarker,
	menuActionMarker,
	menuButtonMarker,
	subItemMarker,
} from './markers.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Fluid Functionalism sidebar menu (registry/default/sidebar-menu.tsx): rows,
// their trailing actions and badge, sub-menus and the skeleton. The traveling
// overlays (hover, active, focus ring) are drawn by
// src/motion/fluid/sidebar-menu.ts; these are the layers' recipes and the rows'.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'

// A trailing action is a 24px box centered on its row (`--row-h`, see `itemRow`).
const actionTop = 'calc((var(--row-h) - 24px) / 2)'

const openAction =
	':has([data-sidebar="menu-action"]:is([data-open], [aria-expanded="true"]))'
// Where a pointer can hover, the row rests on its `--row-gutter` and widens to
// its hover gutter (`--row-gutter-hover`) on hover, focus inside, or a popup
// open on one of its actions. Touch shows the actions, so it keeps the wide one.
const widen = (marker: ReturnType<typeof stylex.defineMarker>) => ({
	// oxlint-disable-next-line glaze-stylex/gated-hover -- spread only inside a canHover branch
	[stylex.when.ancestor(':hover', marker)]: 'var(--row-gutter-hover)',
	[stylex.when.ancestor(':focus-within', marker)]: 'var(--row-gutter-hover)',
	[stylex.when.ancestor(openAction, marker)]: 'var(--row-gutter-hover)',
})

const bareButton = {
	margin: 0,
	borderWidth: 0,
	borderStyle: 'solid',
	backgroundColor: 'transparent',
	color: 'inherit',
	font: 'inherit',
	letterSpacing: 'inherit',
} as const

export const sidebarMenuStyles = stylex.create({
	// Preflight: `ul { list-style: none; margin: 0; padding: 0 }`.
	menu: {
		position: 'relative',
		display: 'flex',
		width: '100%',
		minWidth: 0,
		flexDirection: 'column',
		// FF 216e940c: rows sharing one fluid hover sit 2px apart.
		gap: 2,
		userSelect: 'none',
		listStyle: 'none',
		margin: 0,
		padding: 0,
	},
	// The traveling layers' recipes.
	highlight: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		backgroundColor: colors.hover,
		borderRadius: shape.bg,
	},
	// FF draws the active background and the keyboard ring as overlays that
	// travel between rows; here each is the button's own.
	buttonActive: { backgroundColor: colors.active },
	buttonRing: {
		outlineStyle: { default: 'none', ':focus-visible': 'solid' },
		outlineWidth: 1,
		outlineOffset: 1,
		outlineColor: brand.focusRing,
	},

	item: { position: 'relative', listStyle: 'none' },
	// The row publishes its button's height as --row-h, read through `:has()`
	// on the button's data-size, so the absolutely placed badge and actions
	// center on any row height (FF 070868b: fixed offsets drifted 2px on every
	// height but the one they were tuned for). A sub row redeclares it, so a
	// part reads its own row's height.
	itemRow: {
		'--row-h': {
			default: size.navRow,
			':has(> [data-size="sm"])': '28px',
			':has(> [data-size="lg"])': '48px',
		},
	},
	subItemRow: {
		'--row-h': {
			default: size.navSub,
			':has(> [data-size="sm"])': '24px',
		},
	},

	button: {
		...bareButton,
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		width: '100%',
		boxSizing: 'border-box',
		cursor: 'pointer',
		userSelect: 'none',
		alignItems: 'center',
		gap: 8,
		paddingLeft: 8,
		paddingTop: 0,
		paddingBottom: 0,
		textAlign: 'left',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- traveling ring layer (sidebar-menu ring) in src/motion/fluid/sidebar-menu.ts
		outline: 'none',
		opacity: { default: 1, ':disabled': 0.5 },
		pointerEvents: { default: 'auto', ':disabled': 'none' },
		transitionProperty: 'padding',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		// The trailing gutter is an exact reservation published by the row:
		// --row-gutter at rest, --row-gutter-hover once actions are showing.
		paddingRight: {
			default: 'var(--row-gutter-hover)',
			[canHover]: {
				default: 'var(--row-gutter)',
				...widen(itemMarker),
				...widen(subItemMarker),
			},
		},
		borderRadius: shape.item,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		height: size.navRow,
	},
	buttonSm: { height: 28, fontSize: 12, lineHeight: '18px' },
	// Icon rail: the row is one `navRow` square (the rail token is that square
	// plus the group gutter), its glyph centred by an even inset that equals the
	// expanded row's 8px at the default density, so the glyph never moves. The
	// label stays in the row (the button's accessible name) but takes no paint;
	// anything after it is clipped.
	buttonRail: {
		paddingLeft: `calc((${size.navRow} - ${size.icon}) / 2)`,
		paddingRight: 0,
		overflow: 'hidden',
	},
	buttonLg: { height: 48 },
	buttonOutline: {
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.background,
	},

	// Row label: the ghost span keeps the heaviest weight's width.
	labelBox: {
		display: 'inline-grid',
		minWidth: 0,
		textAlign: 'left',
		transitionProperty: 'opacity',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: tailwindEase,
	},
	// The icon rail's label: transparent, never hidden, so it still names the
	// row. An opacity fade, kept under reduced motion.
	labelRail: { opacity: 0 },
	labelCell: {
		gridColumnStart: 1,
		gridRowStart: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		// The trim box spans cap height to baseline, so the overflow clip would
		// shave ascenders and descenders: symmetric padding extends the clip box
		// past both and the negative margins cancel it out of the row's height.
		paddingTop: '0.25em',
		marginTop: '-0.25em',
		paddingBottom: '0.25em',
		marginBottom: '-0.25em',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	visible: {
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	visibleLit: { color: colors.foreground },
	visibleBold: { fontVariationSettings: font.semibold },
	// A label made of elements only.
	plainLabel: {
		display: 'flex',
		minWidth: 0,
		flex: '1 1 0%',
		alignItems: 'center',
		gap: 8,
		color: colors.mutedForeground,
		transitionProperty: `${colorTransition}, opacity`,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	plainLabelLit: { color: colors.foreground },
	// Glaze addition (FF's rows are one line; shadcn's `size="lg"` team switcher
	// and nav-user rows are two): `description`, a second line under the label at
	// the caption role (shadcn's `text-xs` under `text-sm`), in the ink of
	// DropdownMenu's and CommandMenuItem's description: one contrast step below
	// the label, full muted when the row lights. Both lines truncate; the stack
	// shrinks with the row and leaves `trailing` at the end.
	textStack: {
		display: 'flex',
		minWidth: 0,
		flexDirection: 'column',
		alignItems: 'flex-start',
		rowGap: 6,
	},
	description: {
		maxWidth: '100%',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.caption,
		lineHeight: size.captionLine,
		// The label cell's clip-box padding (see `labelCell`).
		paddingTop: '0.25em',
		marginTop: '-0.25em',
		paddingBottom: '0.25em',
		marginBottom: '-0.25em',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
		color: `color-mix(in oklab, ${colors.mutedForeground} 60%, transparent)`,
		transitionProperty: 'color, opacity',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	descriptionLit: { color: colors.mutedForeground },

	icon: {
		flexShrink: 0,
		display: 'block',
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
		transitionProperty: 'color, stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	iconLit: { color: colors.foreground },
	dotBox: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		width: size.icon,
		height: size.icon,
	},
	dot: {
		width: 8,
		height: 8,
		boxSizing: 'border-box',
		borderRadius: 'calc(infinity * 1px)',
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	dotFilled: {
		backgroundColor: `color-mix(in oklab, ${colors.mutedForeground} 50%, transparent)`,
	},
	dotFilledLit: {
		backgroundColor: `color-mix(in oklab, ${colors.foreground} 60%, transparent)`,
	},
	dotRing: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.mutedForeground} 50%, transparent)`,
	},
	dotRingLit: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.foreground} 60%, transparent)`,
	},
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

	// Trailing action: a 24px box on the row's action axis.
	action: {
		...bareButton,
		padding: 0,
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
		cursor: 'pointer',
		transitionProperty: 'color, background-color, opacity',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		borderRadius: shape.item,
	},
	actionPlaced: {
		position: 'absolute',
		zIndex: 10,
		right: {
			default: 6,
			[stylex.when.ancestor(':has(> [data-sidebar="menu-badge"])', itemMarker)]:
				34,
		},
		top: actionTop,
	},
	actionPlacedSub: {
		position: 'absolute',
		zIndex: 10,
		right: {
			default: 6,
			[stylex.when.ancestor(
				':has(> [data-sidebar="menu-badge"])',
				subItemMarker,
			)]: 34,
		},
		top: actionTop,
	},
	actionFlow: { position: 'relative', flexShrink: 0 },
	// Reveal on the row's own button (its peer), not the <li>: a row that
	// hosts a sub-menu wraps its children too.
	actionReveal: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.siblingBefore(':hover', menuButtonMarker)]: 1,
				[stylex.when.siblingBefore(':focus-visible', menuButtonMarker)]: 1,
				':hover': 1,
				':focus-visible': 1,
				':is([data-open])': 1,
				':is([aria-expanded="true"])': 1,
			},
		},
	},
	// A sub action reveals on its OWN row only.
	actionRevealSub: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', subItemMarker)]: 1,
				[stylex.when.ancestor(':focus-within', subItemMarker)]: 1,
				':is([data-open])': 1,
				':is([aria-expanded="true"])': 1,
			},
		},
	},
	actionIcon: {
		flexShrink: 0,
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', menuActionMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},

	actions: {
		position: 'absolute',
		zIndex: 10,
		right: {
			default: 6,
			[stylex.when.ancestor(':has(> [data-sidebar="menu-badge"])', itemMarker)]:
				34,
		},
		top: actionTop,
		display: 'flex',
		alignItems: 'center',
		gap: 4,
	},
	actionsSub: {
		position: 'absolute',
		zIndex: 10,
		right: {
			default: 6,
			[stylex.when.ancestor(
				':has(> [data-sidebar="menu-badge"])',
				subItemMarker,
			)]: 34,
		},
		top: actionTop,
		display: 'flex',
		alignItems: 'center',
		gap: 4,
	},
	actionsReveal: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.siblingBefore(':hover', menuButtonMarker)]: 1,
				[stylex.when.siblingBefore(':focus-visible', menuButtonMarker)]: 1,
				':hover': 1,
				':focus-within': 1,
				':has([data-open], [aria-expanded="true"])': 1,
			},
		},
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	actionsRevealSub: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', subItemMarker)]: 1,
				[stylex.when.ancestor(':focus-within', subItemMarker)]: 1,
				':has([data-open], [aria-expanded="true"])': 1,
			},
		},
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},

	badge: {
		pointerEvents: 'none',
		position: 'absolute',
		right: 8,
		zIndex: 10,
		display: 'flex',
		height: 20,
		minWidth: 20,
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		paddingInline: 4,
		fontVariantNumeric: 'tabular-nums',
		top: 'calc((var(--row-h) - 20px) / 2)',
		fontSize: size.footnote,
		lineHeight: size.footnoteLine,
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	badgeLit: {
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},

	skeleton: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingInline: 8,
		height: size.navRow,
	},
	// Sizes only: the look and the pulse are `skeleton()`.
	skeletonIcon: { width: 16, height: 16 },
	skeletonText: { height: 16, flex: '1 1 0%' },

	// Icon rail: trailing actions, badges and the skeleton's text give up their
	// paint and hit-testing (and, through `visibility`, the tab order).
	// A row's `trailing` node: pushed to the row's end, muted, outside the
	// text-box-trimmed label (which would clip an inline SVG).
	trailing: {
		marginLeft: 'auto',
		display: 'inline-flex',
		alignItems: 'center',
		flexShrink: 0,
		color: colors.mutedForeground,
	},
	railHidden: {
		opacity: 0,
		visibility: 'hidden',
		pointerEvents: 'none',
	},

	// Sub-menu: the measured-height wrapper and the list.
	// The sub-tree's panel (UI SDK's CollapsiblePanel): its measured height on
	// the moderate spring in, the exit tween out, clipped with a 2px margin.
	subWrapper: {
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
	// ml-[15px] (a margin, not a translate, so the rows' measured rects include
	// it) + 1px border + pl-2 lands the sub-row label (+ the row's own pl-2 =
	// 32px) exactly on the parent label's x (px-2 + 16px icon + gap-2 = 32px).
	sub: {
		position: 'relative',
		marginLeft: 15,
		display: 'flex',
		minWidth: 0,
		flexDirection: 'column',
		borderLeftWidth: 1,
		borderLeftStyle: 'solid',
		borderLeftColor: colors.border,
		paddingLeft: 8,
		gap: 2,
		userSelect: 'none',
		listStyle: 'none',
		marginBlock: 0,
		marginRight: 0,
		paddingBlock: 0,
		paddingRight: 0,
	},
	subButton: {
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		width: '100%',
		boxSizing: 'border-box',
		cursor: 'pointer',
		userSelect: 'none',
		alignItems: 'center',
		gap: 8,
		paddingLeft: 8,
		textAlign: 'left',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- traveling ring layer (sidebar-menu ring) in src/motion/fluid/sidebar-menu.ts
		outline: 'none',
		textDecoration: 'none',
		color: 'inherit',
		transitionProperty: 'padding',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		paddingRight: {
			default: 'var(--row-gutter-hover)',
			[canHover]: { default: 'var(--row-gutter)', ...widen(subItemMarker) },
		},

		height: size.navSub,
		borderRadius: shape.item,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	// FF's `sm` row is the compact body role (12/18) at either density.
	subButtonSm: { height: 24, fontSize: 12, lineHeight: '18px' },
})
