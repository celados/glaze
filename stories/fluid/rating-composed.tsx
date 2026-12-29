import { toSolid } from '@celados/glaze/stylex/compose'
import { ratingStyle } from '@celados/glaze/stylex/rating'
import * as stylex from '@stylexjs/stylex'
import { Rating, RatingItem } from '@ui-sdk/solid/rating'

import { Rating as GlazeRating } from '../../src/components/rating'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a rating built the way an app builds its own,
// from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/rating`) and the look (`stylex/rating`), through
// the package subpaths. The pre-bound `Rating` sits beside it;
// tests/storybook/rating.spec.ts checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function RatingComposed() {
	const r = ratingStyle()
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<Rating aria-label="Composed" {...r.root()}>
				<RatingItem {...r.item()} />
			</Rating>
			<GlazeRating aria-label="Pre-bound" />
		</div>
	)
}
