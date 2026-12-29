import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	createDateInputController,
	DateInput,
} from '../../src/components/date-input'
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

// Date Input on UI SDK (docs/ui-sdk-migration/components/date-input.md): each
// case is one of UI SDK's documented states with Glaze's look; the e2e is
// tests/storybook/date-input.spec.ts and tests/conformance/date-input.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** In a Field, with a description; the value and reason mirrored. */
export function DateInputDefault() {
	const [value, setValue] = createSignal<string | null>('2026-11-02')
	const [reason, setReason] = createSignal('none')
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>Start date</FieldLabel>
					<DateInput
						locale="en-US"
						value={value()}
						onValueChange={(next, details) => {
							setValue(next)
							setReason(details.reason)
						}}
					/>
					<FieldDescription>Month, day and year.</FieldDescription>
				</Field>
				<Readout name="value">{String(value())}</Readout>
				<Readout name="reason">{reason()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Empty: every segment shows its placeholder. */
export function DateInputEmpty() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Birthday</FieldLabel>
				<DateInput locale="en-US" />
			</Field>
		</DemoColumn>
	)
}

/** `granularity="minute"`: the time after the date. */
export function DateInputDateTime() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Departure</FieldLabel>
				<DateInput
					locale="en-US"
					granularity="minute"
					defaultValue="2026-11-02T14:30"
				/>
			</Field>
		</DemoColumn>
	)
}

/** `locale="de-DE"`: day, month, year with dots. */
export function DateInputLocale() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Datum</FieldLabel>
				<DateInput locale="de-DE" defaultValue="2026-11-02" />
			</Field>
		</DemoColumn>
	)
}

/**
 * Out of range: a date after `max` is invalid (UI SDK's `data-invalid` on the
 * box); a weekend is unavailable.
 */
export function DateInputInvalid() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>Check-in</FieldLabel>
					<DateInput
						locale="en-US"
						max="2026-12-31"
						defaultValue="2027-01-04"
					/>
					<FieldDescription>This year only.</FieldDescription>
				</Field>
				<Field>
					<FieldLabel>Meeting day</FieldLabel>
					<DateInput
						locale="en-US"
						unavailable={{ weekday: [0, 6] }}
						defaultValue="2026-11-07"
					/>
				</Field>
				<Field invalid>
					<FieldLabel>Due date</FieldLabel>
					<DateInput locale="en-US" defaultValue="2026-11-02" />
					<FieldError match>That date is taken.</FieldError>
				</Field>
			</div>
		</DemoColumn>
	)
}

/** Disabled and read-only. */
export function DateInputDisabled() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>Disabled</FieldLabel>
					<DateInput locale="en-US" disabled defaultValue="2026-11-02" />
				</Field>
				<Field>
					<FieldLabel>Read-only</FieldLabel>
					<DateInput locale="en-US" readOnly defaultValue="2026-11-02" />
				</Field>
			</div>
		</DemoColumn>
	)
}

/** A native form: `name` submits the ISO date; required and Reset. */
export function DateInputForm() {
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
							.join('&'),
					)
				}}
			>
				<Field>
					<FieldLabel>Arrival</FieldLabel>
					<DateInput locale="en-US" name="arrival" required />
					<FieldError />
				</Field>
				<Field>
					<FieldLabel>Departure</FieldLabel>
					<DateInput
						locale="en-US"
						name="departure"
						defaultValue="2026-11-09"
					/>
				</Field>
				<div {...stylex.attrs(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Book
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

/** A controller sets and clears the date from outside. */
export function DateInputController() {
	const date = createDateInputController()
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => date.setValue('2026-12-24')}
					>
						Christmas Eve
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => date.clear()}
					>
						Clear
					</button>
				</div>
				<DateInput
					locale="en-US"
					aria-label="Delivery"
					controller={date}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value">{String(value())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** A Field's success tick at the box's end; right to left. */
export function DateInputToned() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field success>
					<FieldLabel>Confirmed</FieldLabel>
					<DateInput locale="en-US" defaultValue="2026-11-02" />
				</Field>
				<div dir="rtl">
					<DateInput
						locale="en-US"
						aria-label="Right to left"
						defaultValue="2026-11-02"
					/>
				</div>
			</div>
		</DemoColumn>
	)
}
