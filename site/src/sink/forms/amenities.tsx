import { Field, FieldLabel } from '@celados/glaze/field'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const amenities = [
	{ value: 'breakfast', label: 'Breakfast included', share: 0.58 },
	{ value: 'pool', label: 'Pool', share: 0.34 },
	{ value: 'gym', label: 'Gym', share: 0.61 },
	{ value: 'pets', label: 'Pets welcome', share: 0.27 },
	{ value: 'shuttle', label: 'Airport shuttle', share: 0.22 },
]
const items = amenities.map(({ value, label }) => ({ value, label }))

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 250,
	},
	count: {
		margin: 0,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	strong: {
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
		fontVariantNumeric: 'tabular-nums',
	},
})

/** Several picks narrow the stays; the trigger lists them. */
export default function Amenities() {
	const [value, setValue] = createSignal<string[]>(['breakfast', 'pool'])
	const count = () =>
		Math.round(
			amenities.reduce(
				(total, item) =>
					value().includes(item.value) ? total * item.share : total,
				640,
			),
		)
	return (
		<div {...stylex.attrs(s.root)}>
			<Field>
				<FieldLabel>Hotel amenities</FieldLabel>
				<Select
					multiple
					items={items}
					value={value()}
					onValueChange={setValue}
					placeholder="Any amenities"
				>
					<SelectTrigger />
					<SelectContent />
				</Select>
			</Field>
			<p {...stylex.attrs(s.count)}>
				<strong {...stylex.attrs(s.strong)}>{count()}</strong> stays in Kyoto
				match
			</p>
		</div>
	)
}
