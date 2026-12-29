import * as stylex from '@stylexjs/stylex'

import { brand, colors, motion, shape, size } from './tokens.stylex'

// Rating on UI SDK's Rating (docs/ui-sdk-migration/dom-contract.md#rating).
// FF has no rating; this is Glaze's, in FF's vocabulary: Lucide's star shape,
// filled in the accent up to the score over the hairline ink. Each star is UI
// SDK's `RatingItem`, painted the way UI SDK's page suggests ("Stars": "paint
// the icon up to `calc(var(--rating-fill) * 100%)`, like with a gradient behind
// a star-shaped mask"): a two-stop gradient from the inline start to UI SDK's
// `--rating-fill` (0 to 1, a half star at 0.5, following the pointer's preview)
// under Lucide's star as a mask. The paint is the item's `::before` layer, so
// the mask clips the star alone: UI SDK lays its radios over it (a whole star,
// or each half), and their focus ring draws unclipped.
//
// Every state is a selector on UI SDK's attributes (`data-disabled`,
// `data-readonly`) and its variable.

const forced = '@media (forced-colors: active)'
// Not `:dir(rtl)`: Lightning CSS lowers it to `:lang()`.
const rtl = ':is([dir="rtl"] *)'
const disabled = ':is([data-disabled])'
const readOnly = ':is([data-readonly])'

// Lucide's star (`IconStar`), filled and stroked round so the mask has its
// rounded points; the viewBox leaves room for the stroke.
const starMask =
	'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath fill=%27black%27 stroke=%27black%27 stroke-width=%272%27 stroke-linejoin=%27round%27 d=%27M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z%27/%3E%3C/svg%3E")'

// Token reads stay inside functions called in `stylex.create`.
const accent = () =>
	stylex.firstThatWorks(brand.mark, brand.primary, colors.foreground)
const star = () => `calc(${size.icon} + 4px)`
const fill = 'calc(var(--rating-fill, 0) * 100%)'
const paint = (direction: string, on: string, off: string) =>
	`linear-gradient(${direction}, ${on} ${fill}, ${off} ${fill})`

export const ratingStyles = stylex.create({
	/** UI SDK's root: a row of stars. */
	root: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 2,
		opacity: { default: null, [disabled]: 0.5 },
	},
	/** UI SDK's `RatingItem`: one star, painted to the score. */
	item: {
		position: 'relative',
		display: 'inline-block',
		flexShrink: 0,
		width: star(),
		height: star(),
		borderRadius: shape.small,
		cursor: {
			default: 'pointer',
			[disabled]: 'default',
			[readOnly]: 'default',
		},
		// The filled share is the accent, carried as `color` (the layer reads it).
		color: { default: accent(), [forced]: 'CanvasText' },
		forcedColorAdjust: 'none',
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		// The star: a layer under the radios (it comes first and takes no
		// pointer), painted to the score and masked to the star's shape.
		'::before': {
			content: '""',
			position: 'absolute',
			inset: 0,
			pointerEvents: 'none',
			backgroundImage: {
				default: paint('to right', 'currentColor', colors.borderStrong),
				[rtl]: paint('to left', 'currentColor', colors.borderStrong),
				[forced]: {
					default: paint('to right', 'currentColor', 'GrayText'),
					[rtl]: paint('to left', 'currentColor', 'GrayText'),
				},
			},
			maskImage: starMask,
			maskSize: '100% 100%',
			maskRepeat: 'no-repeat',
		},
	},
})
