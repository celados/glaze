import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	createDatePickerController,
	DatePicker,
	type DatePickerValue,
} from '../../src/components/date-picker'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '../../src/components/field'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Date Picker on UI SDK (docs/ui-sdk-migration/components/date-picker.md):
// each case is one of UI SDK's documented states with Glaze's look, on a fixed
// today (2026-10-16) and `en-US` unless the case is about the locale. The e2e
// is tests/storybook/date-picker.spec.ts and
// tests/conformance/date-picker.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

const today = '2026-10-16'
const show = (value: DatePickerValue) =>
	Array.isArray(value) ? value.join(' → ') : (value ?? 'none')

/** One date in a Field; the value and the reason mirrored. */
export function DatePickerDefault() {
	const [value, setValue] = createSignal<DatePickerValue>('2026-10-14')
	const [reason, setReason] = createSignal('none')
	const [open, setOpen] = createSignal('closed')
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>Due date</FieldLabel>
					<DatePicker
						locale="en-US"
						today={today}
						clearable
						value={value()}
						onValueChange={(next, details) => {
							setValue(next)
							setReason(details.reason)
						}}
						onOpenChange={(next, details) =>
							setOpen(`${next ? 'open' : 'closed'} ${details.reason}`)
						}
					/>
					<FieldDescription>When the invoice is due.</FieldDescription>
				</Field>
				<Readout name="value">{show(value())}</Readout>
				<Readout name="reason">{reason()}</Readout>
				<Readout name="open">{open()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Empty: the placeholder, no clear button. */
export function DatePickerEmpty() {
	return (
		<DemoColumn>
			<DatePicker
				locale="en-US"
				today={today}
				label="Start date"
				placeholder="MM/DD/YYYY"
				clearable
			/>
		</DemoColumn>
	)
}

/** Open from the start: the panel for review. */
export function DatePickerOpen() {
	return (
		<DemoColumn>
			<DatePicker
				locale="en-US"
				today={today}
				label="Due date"
				defaultValue="2026-10-20"
				defaultOpen
			/>
		</DemoColumn>
	)
}

/** `mode="range"`: an input per end, two months paging together. */
export function DatePickerRange() {
	const [value, setValue] = createSignal<DatePickerValue>([
		'2026-10-12',
		'2026-10-16',
	])
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<DatePicker
					locale="en-US"
					mode="range"
					months={2}
					pageBy="page"
					monthFormat="short"
					today={today}
					label="Check in"
					endLabel="Check out"
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value">{show(value())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Presets under the calendar: one picks its range; the chosen one is pressed. */
export function DatePickerPresets() {
	const [value, setValue] = createSignal<DatePickerValue>(null)
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<DatePicker
					locale="en-US"
					mode="range"
					today={today}
					label="From"
					endLabel="To"
					value={value()}
					onValueChange={(next) => setValue(next)}
					presets={[
						{ label: 'Last 7 days', value: ['2026-10-10', '2026-10-16'] },
						{ label: 'Last 30 days', value: ['2026-09-17', '2026-10-16'] },
						{ label: 'This month', value: ['2026-10-01', '2026-10-31'] },
					]}
				/>
				<Readout name="value">{show(value())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** `min`, `max` and unavailable weekends: typed, picked or preset. */
export function DatePickerBounds() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Delivery date</FieldLabel>
				<DatePicker
					locale="en-US"
					today={today}
					min="2026-10-05"
					max="2026-11-20"
					unavailable={[{ weekday: [0, 6] }]}
					defaultValue="2026-10-16"
				/>
				<FieldDescription>A weekday from Oct 5 to Nov 20.</FieldDescription>
			</Field>
		</DemoColumn>
	)
}

/** An invalid field: the danger ring and the error under it. */
export function DatePickerInvalid() {
	return (
		<DemoColumn>
			<Field invalid>
				<FieldLabel>Renewal</FieldLabel>
				<DatePicker locale="en-US" today={today} defaultValue="2026-09-30" />
				<FieldError match>The renewal can't be in the past.</FieldError>
			</Field>
		</DemoColumn>
	)
}

/** Disabled (dimmed, no opening) and read-only (opens, changes nothing). */
export function DatePickerDisabled() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<DatePicker
					locale="en-US"
					today={today}
					label="Disabled"
					triggerLabel="Choose disabled date"
					defaultValue="2026-10-16"
					disabled
				/>
				<DatePicker
					locale="en-US"
					today={today}
					label="Read-only"
					triggerLabel="Choose read-only date"
					defaultValue="2026-10-16"
					readOnly
				/>
			</div>
		</DemoColumn>
	)
}

/** In a form: ISO dates submitted, required blocks an empty one, Reset restores. */
export function DatePickerForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn>
			<form
				{...stylex.attrs(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						[...new FormData(event.currentTarget)]
							.map(([name, value]) => `${name}=${String(value)}`)
							.join('&') || 'nothing',
					)
				}}
			>
				<Field name="due">
					<FieldLabel>Due date</FieldLabel>
					<DatePicker locale="en-US" today={today} required />
					<FieldError match="valueMissing">Choose a due date.</FieldError>
				</Field>
				<DatePicker
					locale="en-US"
					today={today}
					mode="range"
					label="Stay from"
					endLabel="Stay to"
					startName="from"
					endName="to"
					defaultValue={['2026-10-12', '2026-10-16']}
				/>
				<div {...stylex.attrs(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Submit
					</button>
					<button type="reset" {...button({ variant: 'secondary' })}>
						Reset
					</button>
				</div>
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/**
 * A controller sets the value, shows its month and opens the calendar from
 * outside (the value and the month shown are separate, as in UI SDK).
 */
export function DatePickerController() {
	const picker = createDatePickerController()
	const [value, setValue] = createSignal<DatePickerValue>('2026-10-16')
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => {
							picker.setValue('2026-12-25')
							picker.setMonth('2026-12')
						}}
					>
						Choose Christmas
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => picker.open()}
					>
						Open calendar
					</button>
				</div>
				<DatePicker
					locale="en-US"
					today={today}
					label="Due date"
					controller={picker}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value">{show(value())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** German dates; right to left the box and the chevrons turn over. */
export function DatePickerLocale() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<div lang="de">
					<DatePicker
						label="Fälligkeitsdatum"
						triggerLabel="Kalender öffnen"
						previousLabel="Vormonat"
						nextLabel="Folgemonat"
						today={today}
						defaultValue="2026-10-16"
					/>
				</div>
				<div dir="rtl">
					<DatePicker
						locale="en-US"
						label="Due date (RTL)"
						triggerLabel="Choose RTL date"
						today={today}
						defaultValue="2026-10-16"
					/>
				</div>
			</div>
		</DemoColumn>
	)
}

/** Compact beside the default size. */
export function DatePickerCompact() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<DatePicker
					locale="en-US"
					today={today}
					size="compact"
					label="Compact"
					triggerLabel="Choose compact date"
					defaultValue="2026-10-16"
				/>
				<DatePicker
					locale="en-US"
					today={today}
					label="Default"
					triggerLabel="Choose default date"
					defaultValue="2026-10-16"
				/>
			</div>
		</DemoColumn>
	)
}
