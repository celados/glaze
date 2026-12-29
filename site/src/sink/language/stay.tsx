import { Calendar } from '@celados/glaze/calendar'
import { colors, font, size, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { daysBetween, formatDateRange } from '@ui-sdk/core/date'
import { createSignal } from 'solid-js'

import { createMedia } from './shared'

const narrow = '@media (max-width: 640px)'

// Two months must fit the tile's height: a tighter day than the compact step.
const tight = stylex.createTheme(size, {
	control: '26px',
	gap: '4px',
	text: '12px',
	icon: '14px',
})

const s = stylex.create({
	root: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: { default: 24, [narrow]: 14 },
		width: '100%',
	},
	sum: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		minWidth: { default: 128, [narrow]: 0 },
	},
	place: {
		margin: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	nights: {
		margin: 0,
		fontSize: { default: 54, [narrow]: 38 },
		lineHeight: 0.95,
		letterSpacing: '-0.02em',
		whiteSpace: 'nowrap',
	},
	unit: {
		fontSize: typography.fontSize6,
		letterSpacing: 0,
		color: colors.mutedForeground,
	},
	dates: {
		margin: 0,
		fontSize: typography.fontSize4,
		lineHeight: 1.35,
		color: colors.mutedForeground,
	},
})

/** A two-month range: pick check-in, then check-out; the nights count follows. */
export default function Stay() {
	const [range, setRange] = createSignal<[string, string] | null>([
		'2026-11-12',
		'2026-11-16',
	])
	const small = createMedia('(max-width: 640px)')
	const nights = () => {
		const value = range()
		return value ? daysBetween(value[0], value[1]) : 0
	}
	return (
		<div {...stylex.props(s.root)}>
			<Calendar
				mode="range"
				months={small() ? 1 : 2}
				locale="en-GB"
				weekStartsOn={0}
				weekdayFormat="narrow"
				fixedWeeks={false}
				defaultMonth="2026-11"
				value={range()}
				onValueChange={(value) =>
					setRange(
						Array.isArray(value) && value.length === 2
							? [value[0], value[1]]
							: null,
					)
				}
				styles={tight}
			/>
			<div aria-live="polite" {...stylex.props(s.sum)}>
				<p {...stylex.props(s.place)}>Alfama, Lisbon</p>
				<p {...stylex.props(s.nights)}>
					{nights()}
					<span {...stylex.props(s.unit)}>
						{nights() === 1 ? ' night' : ' nights'}
					</span>
				</p>
				<p {...stylex.props(s.dates)}>
					{range()
						? formatDateRange(range()![0], range()![1], 'en-GB')
						: 'Pick check-in, then check-out'}
				</p>
			</div>
		</div>
	)
}
