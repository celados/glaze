import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	firstDayOfWeek,
	monthGrid,
	monthNames,
	weekdayNames,
} from '@ui-sdk/core/date'
import { numberFormatter } from '@ui-sdk/core/number'
import { createMemo, createSignal, For } from 'solid-js'

const WEEK_PLACES = [
	{ city: 'New York', locale: 'en-US' },
	{ city: 'Berlin', locale: 'de-DE' },
	{ city: 'Cairo', locale: 'ar-EG' },
]
const WEEK_MONTH = '2026-12-01'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 236,
	},
	places: { width: '100%' },
	cal: {
		paddingBlock: 8,
		paddingInline: 10,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	top: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
		marginBottom: 2,
	},
	month: {
		margin: 0,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
	start: {
		margin: 0,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	grid: {
		width: '100%',
		borderCollapse: 'collapse',
		fontVariantNumeric: 'tabular-nums',
	},
	th: {
		height: 17,
		padding: 0,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: brand.accent,
	},
	td: {
		height: 17,
		padding: 0,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		textAlign: 'center',
	},
	// The neighbor months' days recede, but stay readable (3:1).
	outside: { color: colors.mutedForeground, opacity: 0.8 },
})

/** One month laid out by three locales: the first weekday and the digits change. */
export default function Weeks() {
	const [place, setPlace] = createSignal(WEEK_PLACES[1])
	const grid = createMemo(() => {
		const locale = place().locale
		const first = firstDayOfWeek(locale)
		return {
			locale,
			first,
			weeks: monthGrid(WEEK_MONTH, { weekStartsOn: first, fixedWeeks: false }),
			names: weekdayNames(locale, 'narrow', first),
			digits: numberFormatter(locale),
			rtl: locale.startsWith('ar'),
		}
	})
	return (
		<div {...stylex.attrs(s.root)}>
			<SegmentedControl
				aria-label="Place"
				size="compact"
				value={place().city}
				onValueChange={(city) => {
					const next = WEEK_PLACES.find((item) => item.city === city)
					if (next) setPlace(next)
				}}
				styles={s.places}
			>
				<For each={WEEK_PLACES}>
					{(item) => (
						<SegmentedControlItem value={item.city} label={item.city} />
					)}
				</For>
			</SegmentedControl>
			<div
				lang={grid().locale}
				dir={grid().rtl ? 'rtl' : 'ltr'}
				{...stylex.attrs(s.cal)}
			>
				<div {...stylex.attrs(s.top)}>
					<p {...stylex.attrs(s.month)}>
						{monthNames(grid().locale)[11]}{' '}
						{new Intl.DateTimeFormat(grid().locale, { year: 'numeric' }).format(
							new Date(2026, 11, 1),
						)}
					</p>
					<p lang="en" dir="ltr" {...stylex.attrs(s.start)}>
						Starts {weekdayNames('en-US', 'long')[grid().first]}
					</p>
				</div>
				<table {...stylex.attrs(s.grid)}>
					<thead>
						<tr>
							<For each={grid().names} keyed={false}>
								{(name) => (
									<th scope="col" {...stylex.attrs(s.th)}>
										{name()}
									</th>
								)}
							</For>
						</tr>
					</thead>
					<tbody>
						<For each={grid().weeks} keyed={false}>
							{(week) => (
								<tr>
									<For each={week()} keyed={false}>
										{(date) => (
											<td
												{...stylex.attrs(
													s.td,
													date().slice(5, 7) !== '12' && s.outside,
												)}
											>
												{grid().digits.format(Number(date().slice(8)))}
											</td>
										)}
									</For>
								</tr>
							)}
						</For>
					</tbody>
				</table>
			</div>
		</div>
	)
}
