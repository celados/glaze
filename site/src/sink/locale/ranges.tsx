import { Toggle } from '@celados/glaze/toggle'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	addDays,
	addMonths,
	addYears,
	clampDate,
	daysBetween,
	endOfMonth,
	endOfWeek,
	firstDayOfWeek,
	formatDate,
	formatDateRange,
	isSameMonth,
	monthGrid,
	startOfMonth,
	startOfWeek,
	todayDate,
	weekdayNames,
} from '@ui-sdk/core/date'
import { createMemo, createSignal, For, onSettled } from 'solid-js'

import { LocaleSwitch } from './shared'

const rangeLocales = ['en-US', 'en-GB', 'ar-EG'] as const

const presets = [
	{
		label: 'This week',
		range: (today: string, first: number) => [
			clampDate(startOfWeek(today, first), today),
			endOfWeek(today, first),
		],
	},
	{
		label: 'Next week',
		range: (today: string, first: number) => [
			startOfWeek(addDays(today, 7), first),
			endOfWeek(addDays(today, 7), first),
		],
	},
	{
		label: 'This month',
		range: (today: string) => [today, endOfMonth(today)],
	},
	{
		label: 'Next month',
		range: (today: string) => [
			startOfMonth(addMonths(today, 1)),
			endOfMonth(addMonths(today, 1)),
		],
	},
	{
		label: 'A year out',
		range: (today: string, first: number) => [
			startOfWeek(addYears(today, 1), first),
			endOfWeek(addYears(today, 1), first),
		],
	},
]

const s = stylex.create({
	ranges: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		width: '100%',
		maxWidth: 270,
	},
	chips: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 6,
	},
	out: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		paddingBlock: 12,
		paddingInline: 14,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
		textAlign: 'center',
	},
	dates: {
		minHeight: '1.4em',
		margin: 0,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.4,
		color: colors.cardForeground,
		textWrap: 'balance',
	},
	meta: {
		minHeight: '1.4em',
		margin: 0,
		fontSize: typography.fontSize3,
		lineHeight: 1.4,
		color: colors.mutedForeground,
	},
	month: {
		display: 'grid',
		gridTemplateColumns: 'repeat(7, 1fr)',
		rowGap: 2,
		fontSize: typography.fontSize3,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'center',
	},
	weekday: {
		paddingBottom: 4,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	day: {
		display: 'grid',
		placeItems: 'center',
		height: 26,
		color: {
			default: colors.mutedForeground,
			// The neighbor months' days recede, but stay readable (3:1).
			':is([data-outside])': `color-mix(in oklab, ${colors.mutedForeground} 80%, transparent)`,
			':is([data-in])': colors.cardForeground,
			':is([data-edge])': brand.accentForeground,
		},
		backgroundColor: {
			default: null,
			':is([data-in])': brand.soft,
			':is([data-edge])': brand.accent,
		},
		fontVariationSettings: {
			default: null,
			':is([data-edge])': font.semibold,
		},
		boxShadow: {
			default: null,
			':is([data-today]:not([data-in]))': `inset 0 0 0 1px ${colors.mutedForeground}`,
		},
		borderRadius: {
			default: 0,
			':is([data-today]:not([data-in]))': shape.small,
		},
		transitionProperty: 'background-color, color',
		transitionDuration: motion.fastDuration,
	},
	cap: {
		borderStartStartRadius: {
			default: null,
			':is([data-cap-start])': shape.small,
		},
		borderEndStartRadius: {
			default: null,
			':is([data-cap-start])': shape.small,
		},
		borderStartEndRadius: { default: null, ':is([data-cap-end])': shape.small },
		borderEndEndRadius: { default: null, ':is([data-cap-end])': shape.small },
	},
})

/** This week, next month. */
export default function Ranges() {
	const [locale, setLocale] = createSignal('en-GB')
	const [preset, setPreset] = createSignal('Next week')
	// The visitor's today: unknown on the server, read once on the client.
	const [today, setToday] = createSignal<string | null>(null)
	onSettled(() => {
		setToday(todayDate())
	})
	const first = () => firstDayOfWeek(locale())
	const rtl = () => locale().startsWith('ar')
	const span = createMemo(() => {
		const now = today()
		if (!now) return null
		const chosen =
			presets.find((entry) => entry.label === preset()) ?? presets[0]
		const [start, end] = chosen.range(now, first())
		return { start, end }
	})
	/** The month of the range's start, each day marked where it sits in the range. */
	const days = createMemo(() => {
		const range = span()
		if (!range) return []
		const inRange = (day: string) => day >= range.start && day <= range.end
		return monthGrid(range.start, { weekStartsOn: first(), fixedWeeks: true })
			.flat()
			.map((day, index, all) => {
				const within = inRange(day)
				return {
					day,
					within,
					outside: !isSameMonth(day, range.start),
					edge: day === range.start || day === range.end,
					today: day === today(),
					capStart: within && (index % 7 === 0 || !inRange(all[index - 1])),
					capEnd: within && (index % 7 === 6 || !inRange(all[index + 1] ?? '')),
				}
			})
	})

	return (
		<div {...stylex.attrs(s.ranges)}>
			<LocaleSwitch
				locales={rangeLocales}
				value={locale()}
				onChange={setLocale}
			/>
			<div role="group" aria-label="Out of office" {...stylex.attrs(s.chips)}>
				<For each={presets}>
					{(entry) => (
						<Toggle
							label={entry.label}
							size="compact"
							pressed={entry.label === preset()}
							onPressedChange={() => setPreset(entry.label)}
						/>
					)}
				</For>
			</div>
			<div aria-live="polite" {...stylex.attrs(s.out)}>
				<p dir={rtl() ? 'rtl' : undefined} {...stylex.attrs(s.dates)}>
					{span()
						? formatDateRange(span()!.start, span()!.end, locale(), {
								weekday: 'short',
								day: 'numeric',
								month: 'short',
							})
						: ' '}
				</p>
				<p {...stylex.attrs(s.meta)}>
					{span()
						? [
								`${daysBetween(span()!.start, span()!.end) + 1} days`,
								isSameMonth(span()!.start, span()!.end)
									? formatDate(span()!.start, locale(), { month: 'long' })
									: 'Across two months',
								span()!.start === today() ? 'From today' : null,
							]
								.filter(Boolean)
								.join(' · ')
						: ' '}
				</p>
			</div>
			<div
				dir={rtl() ? 'rtl' : 'ltr'}
				aria-hidden="true"
				{...stylex.attrs(s.month)}
			>
				<For each={weekdayNames(locale(), 'narrow', first())}>
					{(name) => <span {...stylex.attrs(s.weekday)}>{name}</span>}
				</For>
				<For each={days()} keyed={(cell) => cell.day}>
					{(cell) => (
						<span
							data-outside={cell().outside ? '' : undefined}
							data-in={cell().within ? '' : undefined}
							data-edge={cell().edge ? '' : undefined}
							data-today={cell().today ? '' : undefined}
							data-cap-start={cell().capStart ? '' : undefined}
							data-cap-end={cell().capEnd ? '' : undefined}
							{...stylex.attrs(s.day, s.cap)}
						>
							{formatDate(cell().day, locale(), { day: 'numeric' })}
						</span>
					)}
				</For>
			</div>
		</div>
	)
}
