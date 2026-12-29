import type { StyleXStyles } from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { DataAttrs } from './compose'

import { bannerHostMarker, bannerStyles as s } from '../styles/banner.stylex'
import { colorStyles, toneColors } from '../styles/color'
import { sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/banner`: the Fluid Functionalism Banner look, one
// function per part. The raw styles are src/styles/banner.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div {...host()} inert?>              the grid row; `inert` while closed
//                                         collapses it
//                                         in CSS (`attachBannerMotion` gives
//                                         back a column's gap, moves focus)
//     <div {...item()}>                   the track's item
//       <div {...shell()}>                fades and grows, or slides (fixed)
//         <div {...root()} role="status"> data-slot="banner": the status
//                                         color, fill, a `banner` container
//           <span {...glyph()}><svg {...glyphIcon()} /></span>
//           <p {...title()} />  <p {...description()} />
//           <div {...actions()}>          the actions, ordered by
//             <button {...button({ size: 'compact' },
//                     bannerActionStyleList({ variant }))} />
//           </div>
//           <button {...dismiss()}><svg {...dismissIcon()} /></button>
//         </div>
//       </div>
//     </div>
//   </div>
//
// - Open and closed are the host's `inert`: every change between them is
//   a CSS transition, and a closed banner keeps its DOM (hidden, collapsed).
// - The parts sit on one grid: actions trail a title-only banner and drop under
//   the text with a `description` (an option) or under 24rem (a container
//   query on `root`).

export type BannerStatus = 'default' | 'info' | 'success' | 'warning' | 'error'
export type BannerContrast = 'low' | 'high'
export type BannerVariant = 'inline' | 'fixed'

export type BannerOptions = {
	/** Which status color the banner carries. Default `default`. */
	status?: BannerStatus
	/**
	 * The accent, in place of the one `status` implies: a status color, `'gray'`
	 * (ink) or an imported brand bundle (see `Color`).
	 */
	color?: Color
	/** Radix's high contrast: the glyph and wash come from step 12. */
	highContrast?: boolean
	/**
	 * `low`: neutral fill, colored glyph. `high`: a light wash of the status
	 * color behind the text. Default `low`.
	 */
	contrast?: BannerContrast
	/**
	 * `inline`: a rounded block in the flow of the page. `fixed`: a full-bleed
	 * bar that sticks to the top of its scroll container (on the `host` part).
	 * Default `inline`.
	 */
	variant?: BannerVariant
	/**
	 * The banner holds a `description`: the parts align to its top and the
	 * actions drop under the text.
	 */
	description?: boolean
	/** Pins the banner to one density step; omitted, it follows the size theme. */
	size?: SizeName
}

type BannerPart =
	| 'host'
	| 'item'
	| 'shell'
	| 'root'
	| 'glyph'
	| 'glyphIcon'
	| 'glyphStroke'
	| 'title'
	| 'description'
	| 'actions'
	| 'dismiss'
	| 'dismissIcon'

/** The accent, status and fill a banner's options resolve to. */
function bannerLook(options: BannerOptions) {
	const status = options.status ?? 'default'
	// `color` wins over the accent `status` implies.
	const accent =
		options.color ?? (status === 'default' ? undefined : toneColors[status])
	return {
		status,
		variant: options.variant ?? 'inline',
		contrast: options.contrast ?? 'low',
		accent,
		colored: accent !== undefined && accent !== 'gray',
	}
}

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`bannerStyleList(options).root`). `banner()` is these lists through
 * `stylex.props` (plus each part's `data-*`), the app's styles last.
 */
export function bannerStyleList(
	options: BannerOptions = {},
): Record<BannerPart, StyleXStyles[]> {
	const { variant, contrast, accent, colored } = bannerLook(options)
	const list = {
		// The element that sticks for `fixed`; the root rides inside it.
		host: [bannerHostMarker, s.host, variant === 'fixed' ? s.hostFixed : null],
		item: [s.item],
		shell: [s.shell, variant === 'fixed' ? s.shellFixed : null],
		root: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(accent, options.highContrast),
			s.body,
			options.description ? s.withDescription : null,
			variant === 'fixed' ? s.fixed : s.inline,
			colored ? s.toneColor : s.toneDefault,
			contrast === 'low' ? s.fillLow : colored ? s.fillHigh : s.fillHighNeutral,
		],
		glyph: [s.glyph],
		glyphIcon: [s.glyphSvg],
		glyphStroke: [s.glyphStroke],
		title: [s.title],
		description: [s.description],
		actions: [s.actions, options.description ? s.actionsUnder : null],
		dismiss: [s.dismiss],
		dismissIcon: [s.dismissIcon],
	}
	return list as unknown as Record<BannerPart, StyleXStyles[]>
}

function bannerAttrs(
	options: BannerOptions,
): Partial<Record<BannerPart, DataAttrs>> {
	const { status, variant, contrast } = bannerLook(options)
	return {
		root: {
			'data-slot': 'banner',
			'data-status': status,
			'data-contrast': contrast,
			'data-variant': variant,
		},
		title: { 'data-slot': 'banner-title' },
		description: { 'data-slot': 'banner-description' },
		actions: { 'data-slot': 'banner-actions' },
	}
}

/**
 * The Fluid Functionalism Banner frame as part functions: the status color,
 * fill, glyph, text column and dismiss control. Options (`status`, `color`,
 * `contrast`, `variant`, ...) apply once to every part; each part returns
 * spreadable attributes (`class`, `style`, plus the part's `data-*`), and extra
 * StyleX styles or themes compose after the part's own and win conflicts:
 *
 * `const b = banner({ status: 'warning', description: true }); <div
 * {...b.root()} role="alert"><span {...b.glyph()}>...</span><p
 * {...b.title()}>Heads up</p><p {...b.description()}>...</p></div>`
 *
 * The role and the dismiss logic stay with `Banner`, a shell over this. The
 * appear and dismiss are CSS on the host's `inert`; `attachBannerMotion` on
 * `host` gives back a column's gap and moves focus out of a closing banner.
 */
export const banner = (options: BannerOptions = {}) =>
	bindStyleList(bannerStyleList(options), bannerAttrs(options))

export type BannerActionVariant = 'primary' | 'secondary' | 'ghost'

/**
 * Where an action sits among the banner's actions, as StyleX styles to compose
 * into its button look: `button({ variant, size: 'compact' },
 * bannerActionStyleList({ variant, description }))`. Trailing the title the
 * strongest action goes last; under the text it leads.
 */
export function bannerActionStyleList(options: {
	variant?: BannerActionVariant
	/** The banner holds a description: the actions sit under the text. */
	description?: boolean
}): StyleXStyles[] {
	const variant = options.variant ?? 'secondary'
	if (variant === 'primary')
		return [options.description ? s.orderPrimaryUnder : s.orderPrimary]
	if (variant === 'secondary') return [s.orderSecondary]
	return options.description
		? [s.orderGhost, s.orderGhostUnder]
		: [s.orderGhost]
}
