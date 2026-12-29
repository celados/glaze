import {
	DatePicker,
	type DatePickerPresetItem,
	type DatePickerValue,
} from '@celados/glaze/date-picker'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 320, maxWidth: '100%' } })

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

export default function DatePickerRange() {
	const [range, setRange] = createSignal<DatePickerValue>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<DatePicker
				today={TODAY}
				mode="range"
				label="From"
				endLabel="To"
				placeholder="Pick dates"
				endPlaceholder="End date"
				value={range()}
				onValueChange={setRange}
				presets={presets}
			/>
		</div>
	)
}
