import * as stylex from '@stylexjs/stylex'
import { For, createSignal, createEffect, onCleanup } from 'solid-js'

import { PullToRefresh } from '../../patterns/effects/pull-to-refresh'
import { WheelPicker } from '../../patterns/effects/wheel-picker'
import {
	IconBell,
	IconCircleCheck,
	IconGitPullRequest,
	IconMessageCircle,
} from '../../src/components/icons'
import { Switch } from '../../src/components/switch'
import { inputPreviewStyles as s } from './gesture-input-preview.stylex'
const INITIAL_UPDATES = [
	{
		id: 1,
		icon: IconGitPullRequest,
		title: 'Motion review approved',
		detail: 'The pull request is ready to merge.',
		time: '4m',
	},
	{
		id: 2,
		icon: IconMessageCircle,
		title: 'New component feedback',
		detail: 'The spring feels much closer to native now.',
		time: '18m',
	},
	{
		id: 3,
		icon: IconCircleCheck,
		title: 'Registry checks passed',
		detail: 'All component files resolved successfully.',
		time: '31m',
	},
	{
		id: 4,
		icon: IconBell,
		title: 'Preview deployed',
		detail: 'The latest build is ready to inspect.',
		time: '1h',
	},
	{
		id: 5,
		icon: IconMessageCircle,
		title: 'Docs comment resolved',
		detail: 'The usage example now covers async refreshes.',
		time: '2h',
	},
]
export function PullToRefreshPreview() {
	const [count, setCount] = createSignal(0),
		[latest, setLatest] = createSignal<number | null>(null)
	let disposed = false
	onCleanup(() => {
		disposed = true
	})
	const updates = () =>
		latest()
			? [
					{
						id: latest()!,
						icon: IconBell,
						title: 'You’re all caught up',
						detail: 'The activity feed was refreshed just now.',
						time: 'now',
					},
					...INITIAL_UPDATES,
				]
			: INITIAL_UPDATES
	const refresh = async () => {
		await new Promise((resolve) => setTimeout(resolve, 900))
		if (disposed) return
		setCount((v) => v + 1)
		setLatest(Date.now())
	}
	return (
		<div {...stylex.attrs(s.refreshOuter)}>
			<div {...stylex.attrs(s.phone)}>
				<PullToRefresh
					ariaLabel="Activity feed"
					styles={s.refreshHeight}
					onRefresh={refresh}
				>
					<header {...stylex.attrs(s.header)}>
						<div>
							<p {...stylex.attrs(s.heading)}>Activity</p>
							<p {...stylex.attrs(s.subtitle)}>
								Pull down to check for updates
							</p>
						</div>
						<span {...stylex.attrs(s.badge)}>
							{count() ? `${count()} refreshed` : 'live'}
						</span>
					</header>
					<div {...stylex.attrs(s.feed)}>
						<For each={updates()}>
							{(update, index) => (
								<article
									{...stylex.attrs(
										s.update,
										index() === updates().length - 1 && s.last,
									)}
								>
									<div {...stylex.attrs(s.iconBox)}>
										<update.icon {...stylex.attrs(s.icon)} />
									</div>
									<div {...stylex.attrs(s.updateBody)}>
										<div {...stylex.attrs(s.updateHeading)}>
											<p {...stylex.attrs(s.title)}>{update.title}</p>
											<span {...stylex.attrs(s.time)}>{update.time}</span>
										</div>
										<p {...stylex.attrs(s.detail)}>{update.detail}</p>
									</div>
								</article>
							)}
						</For>
					</div>
				</PullToRefresh>
			</div>
		</div>
	)
}
const MONTHS = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December',
	],
	YEARS = Array.from({ length: 60 }, (_, i) => String(1980 + i)),
	DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))
export function WheelPickerPreview() {
	const [month, setMonth] = createSignal('June'),
		[year, setYear] = createSignal('2004'),
		[day, setDay] = createSignal('9'),
		[sound, setSound] = createSignal(false)
	// The day wheel keeps 31 options; the days the month lacks are disabled,
	// so the wheel passes over them and glides back when the month shortens.
	const dayCount = () =>
			new Date(Number(year()), MONTHS.indexOf(month()) + 1, 0).getDate(),
		days = () =>
			DAYS.map((value) => ({
				label: value,
				value,
				disabled: Number(value) > dayCount(),
			}))
	createEffect(
		() => ({ day: day(), count: dayCount() }),
		(value) => {
			if (Number(value.day) > value.count) setDay(String(value.count))
		},
	)
	return (
		<div {...stylex.attrs(s.wheelOuter)}>
			<span {...stylex.attrs(s.born)}>
				Born{' '}
				<span {...stylex.attrs(s.date)}>
					{month()} {day()}, {year()}
				</span>
			</span>
			<div {...stylex.attrs(s.wheels)}>
				<WheelPicker
					options={MONTHS}
					value={month()}
					onValueChange={setMonth}
					styles={s.month}
					visibleCount={7}
					itemHeight={42}
					sound={sound()}
					aria-label="Month"
				/>
				<WheelPicker
					options={days()}
					value={day()}
					onValueChange={setDay}
					styles={s.day}
					visibleCount={7}
					itemHeight={42}
					sound={sound()}
					aria-label="Day"
				/>
				<WheelPicker
					options={YEARS}
					value={year()}
					onValueChange={setYear}
					styles={s.year}
					visibleCount={7}
					itemHeight={42}
					sound={sound()}
					aria-label="Year"
				/>
			</div>
			<div {...stylex.attrs(s.switch)}>
				<Switch
					checked={sound()}
					onCheckedChange={setSound}
					label="Tick sound"
				/>
			</div>
		</div>
	)
}
