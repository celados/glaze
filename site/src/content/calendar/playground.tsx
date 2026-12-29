import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's calendar playground (lib/docs/playgrounds/calendar.tsx): one calendar
// driven by the questions a booking or scheduling screen asks: one day or a
// range, one month or two (and how they sit), how big the cells are, and
// which days can't be picked.

const s = stylex.create({
	stage: {
		display: 'flex',
		justifyContent: 'center',
		width: '100%',
		paddingBlock: 40,
		paddingInline: { default: 16, '@media (min-width: 640px)': 24 },
		boxSizing: 'border-box',
	},
})

const iso = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// A fixed today (UTC noon, so no time zone moves it): the page is cached, so
// the demo never reads the clock. The code it prints reads the real date.
const TODAY = new Date(Date.UTC(2026, 9, 16, 12))

const inDays = (days: number) =>
	iso(
		new Date(
			TODAY.getUTCFullYear(),
			TODAY.getUTCMonth(),
			TODAY.getUTCDate() + days,
		),
	)

/** Booked nights a few days out, so the demo always shows some (FF's offsets). */
const BOOKED = [4, 5, 6, 12, 19, 20]

function CalendarPlayground(props: { values: PlaygroundValues }) {
	const [date, setDate] = createSignal<CalendarValue>(inDays(0))
	const [range, setRange] = createSignal<CalendarValue>(null)
	const isRange = () => props.values.mode === 'range'
	const two = () => props.values.months === '2'
	const booked = () => props.values.days === 'booked'
	const pick = (next: CalendarValue) =>
		isRange() ? setRange(next) : setDate(next)
	return (
		<div {...stylex.attrs(s.stage)}>
			{/* A new mode or month count is a new calendar; the picks stay. */}
			<Show when={`${props.values.mode}-${props.values.months}`} keyed>
				{(_key) => (
					<Calendar
						mode={isRange() ? 'range' : 'single'}
						months={two() ? 2 : 1}
						orientation={
							two() && props.values.orientation === 'vertical'
								? 'vertical'
								: undefined
						}
						cellSize={
							props.values.cellSize === 'auto'
								? undefined
								: Number(props.values.cellSize)
						}
						today={inDays(0)}
						weekNumbers={props.values.weekNumbers === true}
						weekStartsOn={props.values.weekNumbers ? 1 : undefined}
						min={booked() ? inDays(0) : undefined}
						unavailable={
							booked()
								? BOOKED.map(inDays)
								: props.values.days === 'weekdays'
									? { weekday: [0, 6] }
									: undefined
						}
						weekdayFormat="two-letter"
						value={isRange() ? range() : date()}
						onValueChange={pick}
					/>
				)}
			</Show>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const range = values.mode === 'range'
	const two = values.months === '2'
	const booked = values.days === 'booked'
	const name = range ? 'range' : 'date'
	const props = [
		...(range ? ['mode="range"'] : []),
		...(two ? ['months={2}'] : []),
		...(two && values.orientation === 'vertical'
			? ['orientation="vertical"']
			: []),
		...(values.cellSize !== 'auto' ? [`cellSize={${values.cellSize}}`] : []),
		...(values.weekNumbers ? ['weekNumbers', 'weekStartsOn={1}'] : []),
		...(booked ? ['min={today}', 'unavailable={booked}'] : []),
		...(values.days === 'weekdays'
			? ['unavailable={{ weekday: [0, 6] }}']
			: []),
		'weekdayFormat="two-letter"',
		`value={${name}()}`,
		`onValueChange={set${range ? 'Range' : 'Date'}}`,
	]
	const today = !range || booked
	return [
		"import { Calendar, type CalendarValue } from '@celados/glaze/calendar'",
		"import { createSignal } from 'solid-js'",
		'',
		...(today
			? [
					'const iso = (date: Date) =>',
					"\t`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`",
					'const today = iso(new Date())',
				]
			: []),
		...(booked ? ['const booked = [/* ISO dates of taken nights */]'] : []),
		...(today || booked ? [''] : []),
		range
			? 'const [range, setRange] = createSignal<CalendarValue>(null)'
			: 'const [date, setDate] = createSignal<CalendarValue>(today)',
		'',
		'<Calendar',
		...props.map((prop) => `\t${prop}`),
		'/>',
	].join('\n')
}

const pick = <T,>(list: readonly T[]): T =>
	list[Math.floor(Math.random() * list.length)]!

export default {
	Component: CalendarPlayground,
	controls: [
		{
			key: 'mode',
			label: 'Mode',
			options: [
				{ value: 'single', label: 'Single' },
				{ value: 'range', label: 'Range' },
			],
		},
		{
			key: 'months',
			label: 'Months',
			options: [
				{ value: '1', label: '1' },
				{ value: '2', label: '2' },
			],
		},
		{
			key: 'orientation',
			label: 'Orientation',
			disabled: (values) => values.months === '1',
			options: [
				{ value: 'horizontal', label: 'Horizontal' },
				{ value: 'vertical', label: 'Vertical' },
			],
		},
		{
			key: 'cellSize',
			label: 'Cell size',
			options: [
				{ value: 'auto', label: 'Size' },
				{ value: '40', label: '40px' },
				{ value: '44', label: '44px' },
				{ value: '48', label: '48px' },
			],
		},
		{
			key: 'days',
			label: 'Days',
			section: true,
			options: [
				{ value: 'all', label: 'All open' },
				{ value: 'booked', label: 'Booked + past' },
				{ value: 'weekdays', label: 'Weekdays only' },
			],
		},
		{ key: 'weekNumbers', label: 'Week numbers', toggle: true },
	],
	initial: {
		mode: 'range',
		months: '2',
		orientation: 'horizontal',
		cellSize: 'auto',
		days: 'all',
		weekNumbers: false,
	},
	// FF's randomize: ranges twice as often, the control size twice as often.
	shuffle: () => ({
		mode: pick(['single', 'range', 'range']),
		months: pick(['1', '2']),
		orientation: pick(['horizontal', 'vertical']),
		cellSize: pick(['auto', 'auto', '40', '44', '48']),
		weekNumbers: Math.random() > 0.6,
		days: pick(['all', 'booked', 'weekdays']),
	}),
	code,
	stage: { padding: 'none', align: 'top', minHeight: 420 },
} satisfies Playground
