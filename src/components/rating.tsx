import * as Sdk from '@ui-sdk/solid/rating'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { RatingStyleOptions } from '../stylex/rating'

import { withStyleX } from '../stylex/compose'
import { ratingStyle } from '../stylex/rating'

// Rating on UI SDK (docs/ui-sdk-migration/components/rating.md). UI SDK owns
// the score, a radio per star (or half star) with its name, the roving tab
// stop, the arrows, the pointer preview, the form input and the read-only
// image; Glaze paints Lucide's star, filled in the accent up to the score.
// Built from public layers only: `primitives/rating` and `stylex/rating`.

type RatingOwn = {
	/** Pins the stars to one density step; omitted, they follow the size theme. */
	size?: RatingStyleOptions['size']
	/**
	 * The fill's accent: a status (`'warning'` for gold, `'danger'`, `'success'`,
	 * `'info'`), `'gray'` (ink) or an imported brand bundle. Omitted, it follows
	 * the region's brand. See `Color`.
	 */
	color?: RatingStyleOptions['color']
	/** Radix's high contrast: step 12 for the fill. */
	highContrast?: boolean
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Rating` props verbatim (docs: `@ui-sdk/solid`
 * `components/rating.md`): `value`, `defaultValue`, `onValueChange(value,
 * details)`, `max`, `step` (`0.5` for half stars), `deselectable`, `disabled`,
 * `readOnly`, `required`, `name`, `form`, `loop`, `getValueLabel`,
 * `controller`, `render`, and the `<div>`'s own attributes. Name it with
 * `aria-label`. `children` is withheld: Glaze renders the star.
 */
export type RatingProps = Omit<
	ComponentProps<typeof Sdk.Rating>,
	keyof RatingOwn | 'children'
> &
	RatingOwn

const own = ['size', 'color', 'highContrast', 'styles'] as const

/**
 * A row of stars on UI SDK's Rating: whole or half scores, a preview under the
 * pointer, one tab stop with arrow keys. Read-only, it shows any score (an
 * average of 4.2) as one image named by `getValueLabel`.
 */
export function Rating(props: RatingProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const r = () =>
		ratingStyle({
			size: props.size,
			color: props.color,
			highContrast: props.highContrast,
		})
	return (
		<Sdk.Rating {...rest} {...withStyleX(() => r().root(props.styles), props)}>
			<Sdk.RatingItem {...r().item()} />
		</Sdk.Rating>
	)
}

export { createRatingController } from '@ui-sdk/solid/rating'
export type {
	RatingChangeOptions,
	RatingController,
	RatingItemState,
	RatingState,
	RatingValueChangeReason,
} from '@ui-sdk/solid/rating'
