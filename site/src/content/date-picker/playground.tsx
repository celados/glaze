import {
	DatePicker,
	type DatePickerPresetItem,
	type DatePickerValue,
} from '@celados/glaze/date-picker'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's date picker playground (lib/docs/playgrounds/date-picker.tsx): what
// gets picked, how many months the calendar shows, which days are open, and
// the props that change the field. Glaze's date picker is UI SDK's typed field
// with a calendar button and holds a date only, so FF's Design (outline or
// ghost trigger), Time, Step and Clock controls are left out; its panel lays
// months side by side and has no week column, so Orientation and Week numbers
// are too. Presets apply to a range only.

const s = stylex.create({
	// Top left, so the field never slides sideways as its width changes.
	stage: {
		display: 'flex',
		justifyContent: 'flex-start',
		width: '100%',
		paddingBlock: 64,
		paddingInline: { default: 16, '@media (min-width: 640px)': 24 },
		boxSizing: 'border-box',
	},
	column: { width: 320, maxWidth: '100%' },
})

// A fixed today: the page is cached, so the demo never reads the clock. In an
// app, count from the real date and leave `today` out.
const TODAY = '2026-10-16'

/** An ISO date `days` after TODAY. */
const fromToday = (days: number) => {
	const date = new Date(`${TODAY}T12:00:00Z`)
	date.setUTCDate(date.getUTCDate() + days)
	return date.toISOString().slice(0, 10)
}

const saturday = (6 - new Date(`${TODAY}T12:00:00Z`).getUTCDay() + 7) % 7

const presets: DatePickerPresetItem[] = [
	{ label: 'Next 7 days', value: [fromToday(0), fromToday(6)] },
	{ label: 'Next 14 days', value: [fromToday(0), fromToday(13)] },
	{ label: 'Next 30 days', value: [fromToday(0), fromToday(29)] },
	{
		label: 'This weekend',
		value: [fromToday(saturday), fromToday(saturday + 1)],
	},
]

// Booked nights, counted from today.
const booked = [3, 4, 5, 11, 12].map(fromToday)

function DatePickerPlayground(props: { values: PlaygroundValues }) {
	const range = () => props.values.mode === 'range'
	const booking = () => props.values.days === 'booked'
	const size = () =>
		props.values.size === 'site'
			? undefined
			: (props.values.size as 'default' | 'compact')
	return (
		<div {...stylex.props(s.stage)}>
			<div {...stylex.props(s.column)}>
				{/* Remounted when the mode flips: a date and a range are different values. */}
				<Show when={String(props.values.mode)} keyed>
					{(_mode) => {
						const [value, setValue] = createSignal<DatePickerValue>(null)
						return (
							<DatePicker
								today={TODAY}
								mode={range() ? 'range' : 'single'}
								label={range() ? 'Start date' : 'Date'}
								placeholder={range() ? 'Pick dates' : 'Pick a date'}
								endPlaceholder="End date"
								months={Number(props.values.months)}
								presets={range() && props.values.presets ? presets : undefined}
								min={booking() ? fromToday(0) : undefined}
								unavailable={booking() ? booked : undefined}
								size={size()}
								clearable={props.values.clearable === true}
								disabled={props.values.disabled === true}
								value={value()}
								onValueChange={setValue}
							/>
						)
					}}
				</Show>
			</div>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const range = values.mode === 'range'
	const booking = values.days === 'booked'
	const withPresets = range && values.presets === true
	const attrs = [
		...(range ? ['mode="range"'] : []),
		`placeholder="${range ? 'Pick dates' : 'Pick a date'}"`,
		...(values.months !== '1' ? [`months={${values.months}}`] : []),
		...(withPresets ? ['presets={presets}'] : []),
		...(booking ? ['min={fromToday(0)}', 'unavailable={booked}'] : []),
		...(values.size !== 'site' ? [`size="${values.size}"`] : []),
		...(values.clearable ? ['clearable'] : []),
		...(values.disabled ? ['disabled'] : []),
		'value={value()}',
		'onValueChange={setValue}',
	]
	const helpers = [
		...(withPresets || booking
			? [
					`/** An ISO date \`days\` from today, in local time. */
const fromToday = (days: number) => {
	const date = new Date()
	date.setDate(date.getDate() + days)
	const pad = (n: number) => String(n).padStart(2, '0')
	return \`\${date.getFullYear()}-\${pad(date.getMonth() + 1)}-\${pad(date.getDate())}\`
}`,
				]
			: []),
		...(withPresets
			? [
					`const presets: DatePickerPresetItem[] = [
	{ label: 'Next 7 days', value: [fromToday(0), fromToday(6)] },
	{ label: 'Next 14 days', value: [fromToday(0), fromToday(13)] },
	{ label: 'Next 30 days', value: [fromToday(0), fromToday(29)] },
]`,
				]
			: []),
		...(booking
			? [
					'// Booked nights, counted from today.\nconst booked = [3, 4, 5, 11, 12].map(fromToday)',
				]
			: []),
	]
	const types = withPresets
		? 'DatePicker,\n\ttype DatePickerPresetItem,\n\ttype DatePickerValue,'
		: 'DatePicker,\n\ttype DatePickerValue,'
	return `import {
	${types}
} from '@celados/glaze/date-picker'
import { createSignal } from 'solid-js'
${helpers.length ? `\n${helpers.join('\n\n')}\n` : ''}
const [value, setValue] = createSignal<DatePickerValue>(null)

<DatePicker
${attrs.map((attr) => `\t${attr}`).join('\n')}
/>`
}

export default {
	Component: DatePickerPlayground,
	controls: [
		{
			key: 'mode',
			label: 'Mode',
			options: [
				{ value: 'single', label: 'Date' },
				{ value: 'range', label: 'Range' },
			],
		},
		{
			key: 'presets',
			label: 'Presets',
			toggle: true,
			// Presets are ranges: a single date has none.
			disabled: (values) => values.mode !== 'range',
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
			key: 'days',
			label: 'Days',
			options: [
				{ value: 'all', label: 'All open' },
				{ value: 'booked', label: 'Booked + past' },
			],
		},
		{
			key: 'size',
			label: 'Size',
			options: [
				{ value: 'site', label: 'Site' },
				{ value: 'default', label: 'Default' },
				{ value: 'compact', label: 'Compact' },
			],
		},
		{ key: 'clearable', label: 'Clearable', toggle: true },
		{ key: 'disabled', label: 'Disabled', toggle: true },
	],
	initial: {
		mode: 'single',
		presets: false,
		months: '2',
		days: 'all',
		size: 'site',
		clearable: true,
		disabled: false,
	},
	code,
	stage: { padding: 'none', minHeight: 480, align: 'top' },
	search: true,
} satisfies Playground
