import { Label } from '@celados/glaze/label'
import { Rating } from '@celados/glaze/rating'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, createUniqueId, For } from 'solid-js'

const ratingWords = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Superb']
const aspects = ['Cleanliness', 'Location']

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 240,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	main: { fontSize: typography.fontSize5, color: colors.cardForeground },
	word: {
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
	},
	aspects: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		marginTop: 8,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
})

export default function StayRating() {
	const id = createUniqueId()
	const [overall, setOverall] = createSignal<number | null>(4.5)
	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.row)}>
				<Label for={`${id}-overall`} styles={s.main}>
					Overall
				</Label>
				<span {...stylex.attrs(s.word)}>
					{overall()
						? ratingWords[Math.max(1, Math.floor(overall()!))]
						: 'Not rated'}
				</span>
			</div>
			<Rating
				id={`${id}-overall`}
				step={0.5}
				value={overall()}
				onValueChange={setOverall}
			/>
			<div {...stylex.attrs(s.aspects)}>
				<For each={aspects}>
					{(aspect) => (
						<div {...stylex.attrs(s.row)}>
							<Label for={`${id}-${aspect}`} muted>
								{aspect}
							</Label>
							<Rating
								id={`${id}-${aspect}`}
								size="compact"
								defaultValue={aspect === 'Location' ? 5 : 4}
							/>
						</div>
					)}
				</For>
			</div>
		</div>
	)
}
