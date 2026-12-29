import { IconStarFilled } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { RatingRoot, RatingStar } from './rating-plan'

const VERDICTS = ['Not rated yet', 'Poor', 'Fair', 'Good', 'Great', 'Wonderful']
const STARS = [1, 2, 3, 4, 5]
const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	place: {
		margin: 0,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	stars: {
		display: 'flex',
		gap: 2,
		paddingBlock: 6,
		paddingInline: 10,
		borderRadius: shape.round,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	star: {
		display: 'grid',
		placeItems: 'center',
		width: 40,
		height: 40,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.container,
		backgroundColor: 'transparent',
		color: {
			default: `color-mix(in oklch, ${brand.accent} 18%, ${colors.card})`,
			':is([data-filled])': brand.accent,
		},
		cursor: 'pointer',
		transform: {
			default: null,
			':hover': { default: null, [canHover]: 'scale(1.1)' },
			':active': { default: 'scale(0.92)', [canHover]: 'scale(0.92)' },
		},
		transitionProperty: 'color, transform',
		transitionDuration: motion.moderateDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	word: { margin: 0, fontSize: 32, lineHeight: 1 },
})

/** Stars built from scratch: hover previews, a click or the arrows rate. */
export default function Rating() {
	const [value, setValue] = createSignal(4)
	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.place)}>Ryokan Kikuya, Kanazawa</p>
			<RatingRoot
				value={value()}
				onValueChange={setValue}
				aria-label="Rate your stay"
				{...stylex.props(s.stars)}
			>
				<For each={STARS}>
					{(star) => (
						<RatingStar
							value={String(star)}
							aria-label={`${star} ${star === 1 ? 'star' : 'stars'}, ${VERDICTS[star]}`}
							{...stylex.props(s.star)}
						>
							<IconStarFilled size={30} aria-hidden="true" />
						</RatingStar>
					)}
				</For>
			</RatingRoot>
			<p aria-live="polite" {...stylex.props(s.word)}>
				{VERDICTS[value()]}
			</p>
		</div>
	)
}
