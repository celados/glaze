import * as stylex from '@stylexjs/stylex'

import { cardVars } from './card-vars.stylex'
import { ground } from './ground.stylex'
import { brand, colors, font, shadows, shape, size } from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'

// Fluid Functionalism Card (registry/default/card.tsx): shadcn's compositional
// card on FF tokens. The surface is transparent and borderless; a CardGroup owns
// layout, hairline dividers and the magnetic hover highlight. Tailwind's `/60`
// and `/70` opacity modifiers are oklab mixes with transparent;
// `transition-colors duration-80` is the 80ms color fade.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'
const mix = (color: string, amount: string) =>
	`color-mix(in oklab, ${color} ${amount}, transparent)`
const hairline = () => mix(colors.border, '60%')
const focusRing = () => `0 0 0 1px ${brand.focusRing}`
// A fill over the card's own, under its content: an inset shadow wider than
// any card.
const wash = (color: string) => `inset 0 0 0 100vmax ${color}`
// FF's image edge: an inset 1px outline in the theme's ink at 10%.
// Tailwind v4 resolves `outline-white/10` to an oklab literal (white is
// 0.999994 there), so the mix is spelled the same way.
const edge = () => `color-mix(in oklab, ${colors.overlayInk} 10%, transparent)`

/** Marks a card so its parts follow the card's own :hover and :focus-within. */
export const cardMarker = stylex.defineMarker()
/**
 * Marks the inline-image column, so the header and footer inside it lay out as
 * column rows: CSS reads the image fact, the parts never ask for it.
 */
export const cardColumnMarker = stylex.defineMarker()
/** Marks a CardButton so its glyphs follow the button's own :hover. */
export const cardButtonMarker = stylex.defineMarker()

export const cardGroupStyles = stylex.create({
	group: {
		position: 'relative',
		display: 'grid',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	// A shared frame clips the highlight and dividers to its rounded corners.
	framed: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: hairline(),
		borderRadius: shape.container,
		overflow: 'hidden',
	},
	// Transparent on the page; on a tint or solid region the group returns to
	// the page (`pageRoles` on it) as one opaque panel (`ground.card`).
	fill: { backgroundColor: ground.card, borderRadius: shape.container },
	separated: { gap: 8 },
	joined: { gap: 0 },
	// The count is a per-instance variable: dynamic styles with camelCase
	// properties write a kebab-cased inline variable the emitted rule never reads.
	count: (count: number) => ({ [cardVars.columns]: String(count) }),
	grid: { gridTemplateColumns: `repeat(${cardVars.columns}, minmax(0, 1fr))` },
	highlight: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		zIndex: 0,
		backgroundColor: colors.hover,
		borderRadius: shape.container,
	},
})

export const cardStyles = stylex.create({
	root: {
		boxSizing: 'border-box',
		position: 'relative',
		zIndex: 10,
		minWidth: 0,
		minHeight: 60,
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	stacked: {
		display: 'flex',
		flexDirection: 'column',
		paddingBottom: size.cardPad,
	},
	inline: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		gap: size.cardGap,
		paddingInlineStart: size.cardPad,
	},
	// Center a 32px tile in the 60px row. A frame takes 1px of that inset.
	mediaLeading: { paddingInlineStart: 14 },
	mediaFramed: { paddingInlineStart: 13 },
	// Image on the left; the text and actions ride in a centred column beside it.
	inlineImage: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		gap: size.cardGap,
	},
	// A standalone card's fill: transparent on the page, the page's card on a
	// tint or solid region, where the card returns to the page (`pageRoles`).
	fill: { backgroundColor: ground.card },
	// A standalone card cannot lean on the group highlight, so an interactive one
	// carries its own hover tint, layered over its fill (an inset wash): on a
	// colored ground the fill is the opaque page tile the text reads on, which
	// a translucent tint in its place would drop.
	standaloneInteractive: {
		// Transparent at rest, so only the color fades in.
		boxShadow: {
			default: wash('transparent'),
			':hover': { default: null, [canHover]: wash(colors.hover) },
		},
		transitionProperty: `${colorTransition}, box-shadow`,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// A standalone card is its own tile: rounded and clipped.
	tile: { borderRadius: shape.container, overflow: 'hidden' },
	// Standalone raised tile (`surface: 'raised'`): card fill, shadow2 elevation,
	// panel radius, uniform padding and vertical rhythm for free-form content
	// (stats, forms, tables, lists) as well as Card parts.
	raised: {
		minHeight: 0,
		gap: size.cardGap,
		paddingTop: size.cardPad,
		paddingBottom: size.cardPad,
		paddingInlineStart: size.cardPad,
		paddingInlineEnd: size.cardPad,
		borderRadius: shape.panel,
		backgroundColor: { default: colors.card, [forced]: 'Canvas' },
		color: colors.cardForeground,
		boxShadow: shadows.shadow2,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: 'CanvasText',
	},
	raisedInteractive: {
		boxShadow: {
			default: `${shadows.shadow2}, ${wash('transparent')}`,
			':hover': {
				default: null,
				[canHover]: `${shadows.shadow2}, ${wash(colors.hover)}`,
			},
		},
		transitionProperty: `${colorTransition}, box-shadow`,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	tileFramed: {
		borderRadius: shape.container,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: hairline(),
	},
	disabled: { opacity: 0.5, pointerEvents: 'none' },
	selectedFill: {
		position: 'absolute',
		inset: 0,
		zIndex: -10,
		pointerEvents: 'none',
		backgroundColor: colors.active,
		borderRadius: shape.container,
	},
	divider: {
		position: 'absolute',
		pointerEvents: 'none',
		zIndex: -10,
		backgroundColor: hairline(),
	},
	dividerBottom: { insetInline: 0, bottom: 0, height: 1 },
	// Where both hairlines meet, the vertical one stops 1px short so the
	// horizontal one owns the crossing pixel.
	dividerRight: { top: 0, right: 0, width: 1 },
	dividerRightShort: { bottom: 1 },
	dividerRightFull: { bottom: 0 },
	// The stretched overlay makes the whole card the click target while actions
	// (higher z) stay independently clickable.
	overlay: {
		position: 'absolute',
		inset: 0,
		zIndex: 20,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		borderRadius: 'inherit',
		outline: 'none',
		color: 'inherit',
		font: 'inherit',
		// Inset, so the card's `overflow: hidden` never cuts the ring (FF's
		// `ring-inset`).
		boxShadow: {
			default: null,
			':focus-visible': `inset 0 0 0 1px ${brand.focusRing}`,
		},
	},
	dismiss: {
		boxSizing: 'border-box',
		position: 'absolute',
		right: 8,
		top: 8,
		zIndex: 30,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 28,
		height: 28,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: 'transparent',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': focusRing() },
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// Over media the control needs its own ground; elsewhere the usual hover
	// fill is enough.
	dismissOverMedia: {
		backgroundColor: {
			default: mix(colors.card, '70%'),
			':hover': { default: null, [canHover]: colors.card },
		},
		backdropFilter: 'blur(8px)',
	},
	dismissPlain: {
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
	},
	// Revealed on hover and focus where a pointer can hover, always shown on
	// touch; pointer-events gate alongside opacity so an invisible control never
	// swallows clicks meant for the card.
	dismissHidden: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', cardMarker)]: 1,
				[stylex.when.ancestor(':focus-within', cardMarker)]: 1,
				':focus-visible': 1,
			},
		},
		pointerEvents: {
			default: 'auto',
			[canHover]: {
				default: 'none',
				[stylex.when.ancestor(':hover', cardMarker)]: 'auto',
				[stylex.when.ancestor(':focus-within', cardMarker)]: 'auto',
				':focus-visible': 'auto',
			},
		},
		// `transition-opacity` follows `transition-colors` in Tailwind's order,
		// so it alone is the transition.
		transitionProperty: 'opacity',
	},
	dismissIcon: {
		display: 'block',
		width: size.dismissIcon,
		height: size.dismissIcon,
	},
	inlineColumn: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'center',
		gap: 8,
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		paddingBlock: size.cardInlinePy,
		paddingInlineEnd: size.cardPad,
	},
	inlineColumnFlush: {
		paddingBlock: 0,
		paddingInlineEnd: 0,
	},
	// An inline card has one line: the corner dismiss would sit on the title's
	// tail, so the header yields right padding while it is present (always on
	// touch, where the dismiss is always shown).
	headerYieldOnHover: {
		paddingInlineEnd: {
			default: 40,
			// The inline headers this composes over set no end padding of their own.
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', cardMarker)]: 40,
				[stylex.when.ancestor(':focus-within', cardMarker)]: 40,
			},
		},
	},

	headerYield: { paddingInlineEnd: 40 },
})

export const cardPartStyles = stylex.create({
	header: {
		display: 'grid',
		gridAutoRows: 'min-content',
		alignItems: 'start',
		gap: 4,
	},
	// A CardAction in the header takes its own column.
	headerWithAction: { gridTemplateColumns: '1fr auto' },
	headerStacked: { paddingInline: size.cardPad, paddingTop: size.cardPad },
	// Beside an image the header is a row of the column, not a flex cell.
	headerInline: {
		minWidth: 0,
		flexGrow: {
			default: 1,
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 0,
		},
		flexShrink: 1,
		flexBasis: {
			default: '0%',
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 'auto',
		},
		paddingBlock: {
			default: size.cardInlinePy,
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 0,
		},
	},
	headerInlineFlush: { paddingBlock: 0 },
	title: {
		display: 'inline-grid',
		gridTemplateColumns: 'minmax(0, 1fr)',
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
	},
	// Ghost-span pattern: an invisible semibold copy reserves the width so the
	// resting to active weight animation never reflows the row.
	titleCell: {
		gridColumnStart: 1,
		gridRowStart: 1,
		minWidth: 0,
		// Clipped along the line only: a trimmed inline title's box ends at the
		// baseline, and a block-axis clip would cut its descenders. `clip` (not
		// `hidden`) keeps the other axis visible and still ellipsizes.
		overflowX: 'clip',
		overflowY: 'visible',
		textOverflow: 'ellipsis',
	},
	titleGhost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	titleText: {
		color: colors.foreground,
		fontVariationSettings: font.normal,
		transitionProperty: 'font-variation-settings',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	titleEmphasized: { fontVariationSettings: font.semibold },
	// Inline rows trim the title to cap height so it centres tightly against the
	// media and actions.
	trim: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	// FF's base layer: `p { text-wrap: pretty }`.
	description: {
		margin: 0,
		textWrap: 'pretty',
		color: colors.mutedForeground,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
	},
	action: {
		position: 'relative',
		zIndex: 30,
		gridColumnStart: 2,
		gridRow: '1 / span 2',
		alignSelf: 'start',
		justifySelf: 'end',
	},
	// Stacks its parts (a CardFeature list) on the card's own rhythm; FF leaves
	// CardContent unstyled and every docs example adds `flex flex-col gap-3`.
	content: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.cardGap,
		paddingInline: size.cardPad,
		paddingTop: size.cardGap,
	},
	contentFlush: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.cardGap,
	},
	contentInline: { padding: null },
	footer: {
		position: 'relative',
		zIndex: 30,
		display: 'flex',
		alignItems: 'center',
		gap: 4,
	},
	footerWrap: { flexWrap: 'wrap' },
	footerStacked: { paddingInline: size.cardPad, paddingTop: size.cardGap },
	footerInline: {
		flexShrink: {
			default: 0,
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 1,
		},
		flexWrap: {
			default: null,
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 'wrap',
		},
		marginInlineStart: {
			default: 'auto',
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 0,
		},
		paddingInlineEnd: {
			default: size.cardPad,
			[stylex.when.ancestor(':is(*)', cardColumnMarker)]: 0,
		},
	},
	footerInlineFlush: { paddingInlineEnd: 0 },
	media: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		flexShrink: 0,
	},
	mediaStacked: { marginBottom: 8 },
	mediaLogo: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
	},
	mediaJoin: { width: 8, height: 1, backgroundColor: colors.border },
	mediaImage: {
		objectFit: 'contain',
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineColor: edge(),
		outlineOffset: -1,
		borderRadius: shape.bg,
	},
	mediaTile: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 32,
		height: 32,
		backgroundColor: colors.hover,
		borderRadius: shape.bg,
	},
	mediaTint: { backgroundColor: mix(brand.accent, '16%') },
	mediaAccent: { color: brand.accent },
	mediaIcon: {
		display: 'block',
		width: size.cardMediaIcon,
		height: size.cardMediaIcon,
		color: colors.mutedForeground,
	},
	// The image keeps a fixed 2px corner radius in every state.
	image: {
		objectFit: 'cover',
		borderRadius: 2,
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineColor: edge(),
		outlineOffset: -1,
	},
	imageStacked: { width: '100%', aspectRatio: '16 / 9' },
	imageInline: { width: 160, height: 160, flexShrink: 0 },
	imageRaised: { borderRadius: shape.bg },
	eyebrow: {
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.semibold,
	},
	feature: { display: 'flex', alignItems: 'flex-start', gap: size.gap },
	featureIcon: {
		display: 'block',
		flexShrink: 0,
		marginTop: 2,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
	},
	featureText: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
	},
	featureTitle: {
		color: colors.foreground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.semibold,
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	featureDescription: {
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
})

export const cardButtonStyles = stylex.create({
	root: {
		boxSizing: 'border-box',
		position: 'relative',
		zIndex: 30,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		height: 28,
		margin: 0,
		paddingBlock: 0,
		paddingInline: 10,
		borderWidth: 0,
		borderRadius: shape.button,
		fontFamily: 'inherit',
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.normal,
		textDecoration: 'none',
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': focusRing() },
		opacity: { default: 1, ':disabled': 0.5 },
		pointerEvents: { default: 'auto', ':disabled': 'none' },
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// Follows `brand.primary` like the Button's primary; unset, the ink.
	primary: {
		[cardVars.primary]: stylex.firstThatWorks(brand.primary, colors.foreground),
		backgroundColor: {
			default: cardVars.primary,
			':hover': { default: null, [canHover]: mix(cardVars.primary, '90%') },
			':active': {
				default: mix(cardVars.primary, '80%'),
				[canHover]: mix(cardVars.primary, '80%'),
			},
		},
		color: stylex.firstThatWorks(brand.primaryForeground, colors.background),
	},
	secondary: {
		backgroundColor: {
			default: colors.accent,
			':hover': { default: null, [canHover]: mix(colors.accent, '80%') },
			':active': { default: colors.accent, [canHover]: colors.accent },
		},
		color: colors.foreground,
	},
	ghost: {
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':active': { default: colors.active, [canHover]: colors.active },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
	},
	link: {
		backgroundColor: 'transparent',
		color: colors.foreground,
		textDecoration: {
			default: 'none',
			':hover': { default: null, [canHover]: 'underline' },
		},
		textUnderlineOffset: 4,
		paddingInline: 0,
		height: 'auto',
	},
	label: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	glyph: {
		display: 'block',
		flexShrink: 0,
		width: size.cardButtonIcon,
		height: size.cardButtonIcon,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', cardButtonMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	external: {
		display: 'block',
		flexShrink: 0,
		width: 13,
		height: 13,
		rotate: '-45deg',
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', cardButtonMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
})
