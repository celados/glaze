import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import { colors, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

// A fixed check-in, so the server and the browser print the same dates.
const checkIn = new Date(2026, 7, 14)
const shortDate = (date: Date) =>
	date.toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
	})

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 10,
	},
	group: { width: 196, height: 76 },
	control: {
		height: '100%',
		fontSize: typography.fontSize9,
		lineHeight: 1,
		textAlign: 'center',
	},
	unit: { fontSize: typography.fontSize4, color: colors.mutedForeground },
	dates: {
		margin: 0,
		paddingBlock: 6,
		paddingInline: 12,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
})

/** A stepper clamped to 1–21 nights; the checkout date follows. */
export default function Nights() {
	const [nights, setNights] = createSignal<number | null>(3)
	const checkOut = () => {
		const date = new Date(checkIn)
		date.setDate(checkIn.getDate() + (nights() ?? 0))
		return date
	}
	return (
		<div {...stylex.attrs(s.root)}>
			<NumberInput value={nights()} onValueChange={setNights} min={1} max={21}>
				<NumberInputGroup styles={s.group}>
					<NumberInputControl aria-label="Nights" styles={s.control} />
					<NumberInputDecrement aria-label="One night fewer" />
					<NumberInputIncrement aria-label="One more night" />
				</NumberInputGroup>
			</NumberInput>
			<span {...stylex.attrs(s.unit)}>
				{nights() === 1 ? 'night' : 'nights'}
			</span>
			<p {...stylex.attrs(s.dates)}>
				{shortDate(checkIn)} → {nights() ? shortDate(checkOut()) : '…'}
			</p>
		</div>
	)
}
