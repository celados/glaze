import type { StyleXStyles } from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { DataAttrs } from './compose'

import {
	cardButtonMarker,
	cardButtonStyles as b,
	cardColumnMarker,
	cardGroupStyles as g,
	cardMarker,
	cardPartStyles as p,
	cardStyles as s,
} from '../styles/card.stylex'
import { colorStyles } from '../styles/color'
import { surfaceScope } from '../styles/elevation.stylex'
import { pageRoles } from '../styles/page-roles.stylex'
import { sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/card`: the Fluid Functionalism Card look. `card()`
// styles each Card part for one card's state, `cardGroup()` the group around
// cards and `cardButton()` a footer action. The Card components
// (src/components/card.tsx) read the state from their group and children and
// call these; an app that composes its own card passes the state itself.
//
// The structure the selectors assume (the contract):
//
//   <div {...cardGroup().group()}            data-slot="card-group"; the
//        data-orientation="card|inline">     group's fluid hover
//                                            (`attachCardGroup`) goes here
//     <div {...card().root()}>               data-slot="card"; position:
//                                            relative, the layers sit in it
//       <span {...selectedFill()} />         the selection fill (selected)
//       <span {...dividerBottom()} />        hairlines toward the neighbours
//       <span {...dividerRight()} />         (grouped, joined)
//       <a|button {...overlay()} />          the stretched target
//       <div {...header()}>                  data-slot="card-header"
//         <span {...title()}><span {...titleGhost()} /><span {...titleText()} /></span>
//         <p {...description()} />  <div {...action()} />
//       </div>
//       <div {...content()} />  <div {...footer()}><a {...cardButton().root()} /></div>
//       <button {...dismiss()}><Icon {...dismissIcon()} /></button>
//     </div>
//   </div>
//
// - `root` carries the card marker: the title, dismiss and footer buttons react
//   to the card's `:hover` / `:focus-within` (`when.ancestor`).
// - An inline card holding an `image` puts the other parts in `inlineColumn`.
// - `cardGroup().highlight()` is a look for the motion (its `highlight`), not an element.

export type CardOrientation = 'card' | 'inline'

/**
 * Visual surface of a standalone card:
 * - `'plain'` (default): FF's transparent, borderless card; parts
 *   (`CardHeader`, `CardContent`, `CardFooter`) carry their own padding.
 * - `'raised'`: a self-contained elevated tile (`colors.card`,
 *   `shadows.shadow2`, `shape.panel`, `size.cardPad` padding and
 *   `size.cardGap` rhythm) for free-form content (stats, forms, tables, lists)
 *   as well as Card parts. Ignored inside a `CardGroup`.
 */
export type CardSurface = 'plain' | 'raised'

export type CardOptions = {
	/**
	 * Visual surface of a standalone card (`'plain'` transparent by default, or
	 * `'raised'` for a padded elevated tile around free-form content or Card
	 * parts). Ignored inside a `CardGroup`, where the group owns framing.
	 *
	 * @default 'plain'
	 */
	surface?: CardSurface
	/**
	 * Stacked vertically (media and header on top) or a horizontal row (leading
	 * media, trailing footer). A card in a `CardGroup` takes the group's.
	 *
	 * @default 'card'
	 */
	orientation?: CardOrientation
	/**
	 * The card holds a prominent `image` part. An inline card then reflows: the
	 * image leads and the other parts ride in an `inlineColumn`.
	 */
	image?: boolean
	/** The first part is a media tile or logo strip. */
	leadsWithMedia?: boolean
	/** Tint the media icon and tile in the brand accent on cards without a hover fill. */
	mediaAccent?: boolean
	/** Whether the enclosing group highlights clickable cards. Defaults to true. */
	fluidHover?: boolean
	/** Persistent selected state: the selection fill and an emphasized title. */
	selected?: boolean
	disabled?: boolean
	/**
	 * The whole card is a target (an `<a>` root, or a stretched overlay): a
	 * standalone card gets the hover and press fill. Ignored inside a group,
	 * whose fluid hover previews the target.
	 */
	interactive?: boolean
	/**
	 * Inside a `CardGroup`: the group draws the shared surface and hairlines, so
	 * the card is not its own tile.
	 */
	grouped?: boolean
	/** Grouped, separated and outlined: each card carries its own frame. */
	framed?: boolean
	/** A header part holds an `action`: it takes its own top-right column. */
	action?: boolean
	/** A corner dismiss is shown: an inline header yields room for it. */
	dismissible?: boolean
	/**
	 * Where a pointer can hover, keep the dismiss control hidden until the card
	 * is hovered or holds focus. Touch always shows it.
	 *
	 * @default true
	 */
	dismissOnHover?: boolean
	/** Pins this card to one density step; omitted, it follows the size theme. */
	size?: SizeName
	/**
	 * The accent of brand-colored parts inside (a primary footer button, links):
	 * a status, `'gray'` or an imported brand bundle (see `Color`). Omitted, the
	 * card follows the region's brand.
	 */
	color?: Color
	/** Radix's high contrast, for `color`. */
	highContrast?: boolean
	/** A bottom divider is drawn: the right divider stops short of it. */
	bottomDivider?: boolean
}

type CardPart =
	| 'root'
	| 'selectedFill'
	| 'dividerBottom'
	| 'dividerRight'
	| 'overlay'
	| 'header'
	| 'eyebrow'
	| 'title'
	| 'titleGhost'
	| 'titleText'
	| 'description'
	| 'action'
	| 'content'
	| 'footer'
	| 'media'
	| 'mediaIcon'
	| 'logos'
	| 'logo'
	| 'logoJoin'
	| 'logoImage'
	| 'image'
	| 'inlineColumn'
	| 'dismiss'
	| 'dismissIcon'
	| 'feature'
	| 'featureIcon'
	| 'featureText'
	| 'featureTitle'
	| 'featureDescription'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`cardStyleList(options).title`). `card()` is these lists through
 * `stylex.props` (plus each part's `data-*`), the app's styles last.
 */
export function cardStyleList(
	options: CardOptions = {},
): Record<CardPart, StyleXStyles[]> {
	const inline = options.orientation === 'inline'
	const inlineImage = inline && !!options.image
	const hide = options.dismissOnHover ?? true
	// A corner dismiss in an inline card: the header yields room for it.
	const yields =
		options.dismissible && inline ? (hide ? 'hover' : 'always') : null
	const grouped = !!options.grouped
	const interactive = options.interactive && !options.disabled
	const hovers = interactive && (!grouped || options.fluidHover !== false)
	const tinted = options.mediaAccent && !hovers
	const raised = !grouped && options.surface === 'raised'
	const list = {
		root: [
			cardMarker,
			options.size ? sizeThemes[options.size] : null,
			// On any ground a card reads the page's roles (a grouped one, its
			// group's).
			...(grouped ? [] : pageRoles),
			raised ? surfaceScope[3] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
			inlineImage ? s.inlineImage : inline ? s.inline : s.stacked,
			!grouped && !raised ? s.fill : null,
			!grouped ? s.tile : null,
			raised ? s.raised : null,
			inline && !inlineImage && options.leadsWithMedia
				? grouped && options.framed
					? s.mediaFramed
					: s.mediaLeading
				: null,
			!grouped && interactive
				? raised
					? s.raisedInteractive
					: s.standaloneInteractive
				: null,
			grouped && options.framed ? s.tileFramed : null,
			options.disabled ? s.disabled : null,
		],
		selectedFill: [s.selectedFill],
		dividerBottom: [s.divider, s.dividerBottom],
		dividerRight: [
			s.divider,
			s.dividerRight,
			options.bottomDivider ? s.dividerRightShort : s.dividerRightFull,
		],
		overlay: [s.overlay],
		header: [
			p.header,
			options.action ? p.headerWithAction : null,
			inline
				? [p.headerInline, raised ? p.headerInlineFlush : null]
				: raised
					? null
					: p.headerStacked,
			yields === 'hover' ? s.headerYieldOnHover : null,
			yields === 'always' ? s.headerYield : null,
		],
		eyebrow: [p.eyebrow],
		title: [p.title],
		// The title is drawn twice so a weight change never moves the layout: a
		// hidden bold copy sizes the cell, the visible text sits over it.
		titleGhost: [p.titleCell, p.titleGhost, inline ? p.trim : null],
		titleText: [
			p.titleCell,
			p.titleText,
			options.selected ? p.titleEmphasized : null,
			inline ? p.trim : null,
		],
		description: [p.description],
		action: [p.action],
		content: [inline ? null : raised ? p.contentFlush : p.content],
		footer: [
			p.footer,
			inline
				? [p.footerInline, raised ? p.footerInlineFlush : null]
				: [p.footerWrap, raised ? null : p.footerStacked],
		],
		media: [
			p.mediaTile,
			tinted ? p.mediaTint : null,
			inline ? null : p.mediaStacked,
		],
		mediaIcon: [p.mediaIcon, tinted ? p.mediaAccent : null],
		logos: [p.media, inline ? null : p.mediaStacked],
		logo: [p.mediaLogo],
		logoJoin: [p.mediaJoin],
		logoImage: [p.mediaImage],
		image: [
			p.image,
			inline ? p.imageInline : p.imageStacked,
			raised ? p.imageRaised : null,
		],
		inlineColumn: [
			cardColumnMarker,
			s.inlineColumn,
			raised ? s.inlineColumnFlush : null,
		],
		dismiss: [
			s.dismiss,
			options.image ? s.dismissOverMedia : s.dismissPlain,
			hide ? s.dismissHidden : null,
		],
		dismissIcon: [s.dismissIcon],
		feature: [p.feature],
		featureIcon: [p.featureIcon],
		featureText: [p.featureText],
		featureTitle: [p.featureTitle],
		featureDescription: [p.featureDescription],
	}
	return list as unknown as Record<CardPart, StyleXStyles[]>
}

function cardAttrs(options: CardOptions): Partial<Record<CardPart, DataAttrs>> {
	const inline = options.orientation === 'inline'
	return {
		root: {
			'data-slot': 'card',
			'data-orientation': inline ? 'inline' : 'card',
			'data-selected': options.selected ? '' : undefined,
			// A click target the card group's fluid hover may light.
			'data-interactive':
				options.interactive && !options.disabled ? '' : undefined,
		},
		header: { 'data-slot': 'card-header' },
		eyebrow: { 'data-slot': 'card-eyebrow' },
		title: { 'data-slot': 'card-title' },
		description: { 'data-slot': 'card-description' },
		action: { 'data-slot': 'card-action' },
		content: { 'data-slot': 'card-content' },
		footer: { 'data-slot': 'card-footer' },
		media: { 'data-slot': 'card-media' },
		logos: { 'data-slot': 'card-media' },
		image: { 'data-slot': 'card-image' },
		feature: { 'data-slot': 'card-feature' },
	}
}

/**
 * The Fluid Functionalism Card look as part functions, for a card you compose
 * yourself. Options apply once to every part; each part returns spreadable
 * attributes (`class`, `style`, plus the part's `data-slot`), and extra StyleX
 * styles or themes compose after the part's own and win conflicts. A clickable
 * card can be the link itself:
 *
 * `const c = card({ interactive: true }); <a href={url}
 * {...c.root(s.link)}><div {...c.header()}><span
 * {...c.title()}>Docs</span></div></a>`
 *
 * Parts: root, selectedFill, dividerBottom, dividerRight, overlay, header,
 * eyebrow, title (+ titleGhost, titleText), description, action, content,
 * footer, media (+ mediaIcon), logos (+ logo, logoJoin, logoImage), image,
 * inlineColumn, dismiss (+ dismissIcon), feature (+ featureIcon, featureText,
 * featureTitle, featureDescription). Which dividers show (none next to the lit
 * or selected card) and image detection stay with `Card` and `CardGroup`, which
 * are shells over this.
 */
export const card = (options: CardOptions = {}) =>
	bindStyleList(cardStyleList(options), cardAttrs(options))

export type CardGroupOptions = {
	/**
	 * `outlined` draws one shared frame around joined cards (separated cards take
	 * `card({ framed: true })`).
	 */
	border?: 'none' | 'outlined'
	/** Individually shaped cards with a gap, instead of one block. */
	separated?: boolean
	/** Grid columns. Default 1. */
	columns?: number
}

/**
 * The card group's parts: `group` (the grid, hairline frame and gap) and
 * `highlight` (the fluid hover highlight's look, `attachCardGroup`'s
 * `highlight`).
 */
export const cardGroup = (options: CardGroupOptions = {}) =>
	bindStyleList(cardGroupStyleList(options))

/** The card group's parts as ordered StyleX styles (see `cardStyleList`). */
export function cardGroupStyleList(
	options: CardGroupOptions = {},
): Record<'group' | 'highlight', StyleXStyles[]> {
	return {
		group: [
			...pageRoles,
			g.group,
			g.fill,
			options.border === 'outlined' && !options.separated ? g.framed : null,
			options.separated ? g.separated : g.joined,
			g.grid,
			g.count(Math.max(1, options.columns ?? 1)),
		] as StyleXStyles[],
		highlight: [g.highlight] as StyleXStyles[],
	}
}

export type CardButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link'

/**
 * A self-contained footer action's parts: `root` (the `<button>` or `<a>`),
 * `glyph` (an icon), `label` (the text span) and `external` (the trailing
 * arrow). The root carries the card button marker its glyphs react to.
 */
export const cardButton = (options: { variant?: CardButtonVariant } = {}) =>
	bindStyleList(cardButtonStyleList(options))

/** A footer action's parts as ordered StyleX styles (see `cardStyleList`). */
export function cardButtonStyleList(
	options: { variant?: CardButtonVariant } = {},
): Record<'root' | 'glyph' | 'label' | 'external', StyleXStyles[]> {
	return {
		root: [
			cardButtonMarker,
			b.root,
			b[options.variant ?? 'ghost'],
		] as StyleXStyles[],
		glyph: [b.glyph] as StyleXStyles[],
		label: [b.label] as StyleXStyles[],
		external: [b.external] as StyleXStyles[],
	}
}
