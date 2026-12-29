import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Field, FieldError, FieldLabel } from '../../src/components/field'
import {
	createTimeInputController,
	TimeInput,
} from '../../src/components/time-input'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Time Input on UI SDK (docs/ui-sdk-migration/components/time-input.md): each
// case is one of UI SDK's documented states with Glaze's look; the e2e is
// tests/storybook/time-input.spec.ts and tests/conformance/time-input.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** In a Field on a 12-hour clock; the 24-hour value mirrored. */
export function TimeInputDefault() {
	const [value, setValue] = createSignal<string | null>('09:30')
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>Meeting time</FieldLabel>
					<TimeInput
						locale="en-US"
						value={value()}
						onValueChange={(next) => setValue(next)}
					/>
				</Field>
				<Readout name="value">{String(value())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** The same evening on a 12-hour clock, a 24-hour clock and with seconds. */
export function TimeInputClock() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>12-hour clock</FieldLabel>
					<TimeInput locale="en-US" hourCycle={12} defaultValue="18:45" />
				</Field>
				<Field>
					<FieldLabel>24-hour clock</FieldLabel>
					<TimeInput locale="en-US" hourCycle={24} defaultValue="18:45" />
				</Field>
				<Field>
					<FieldLabel>With seconds</FieldLabel>
					<TimeInput
						locale="en-US"
						granularity="second"
						hourCycle={24}
						defaultValue="18:45:30"
					/>
				</Field>
			</div>
		</DemoColumn>
	)
}

/** Outside opening hours (`min`, `max`): invalid. */
export function TimeInputInvalid() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Pickup</FieldLabel>
				<TimeInput
					locale="en-US"
					min="09:00"
					max="17:30"
					defaultValue="18:00"
				/>
				<FieldError />
			</Field>
		</DemoColumn>
	)
}

/** Disabled and read-only. */
export function TimeInputDisabled() {
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<Field>
					<FieldLabel>Disabled</FieldLabel>
					<TimeInput locale="en-US" disabled defaultValue="09:30" />
				</Field>
				<Field>
					<FieldLabel>Read-only</FieldLabel>
					<TimeInput locale="en-US" readOnly defaultValue="09:30" />
				</Field>
			</div>
		</DemoColumn>
	)
}

/** A native form: `name` submits the 24-hour time; required and Reset. */
export function TimeInputForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn>
			<form
				{...stylex.attrs(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						`alarm=${String(new FormData(event.currentTarget).get('alarm'))}`,
					)
				}}
			>
				<Field>
					<FieldLabel>Alarm</FieldLabel>
					<TimeInput
						locale="en-US"
						name="alarm"
						required
						defaultValue="07:15"
					/>
				</Field>
				<div {...stylex.attrs(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Set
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

/** A controller sets and clears the time from outside. */
export function TimeInputController() {
	const time = createTimeInputController()
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<DemoColumn>
			<div {...stylex.attrs(s.column)}>
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => time.setValue('12:00')}
					>
						Noon
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => time.clear()}
					>
						Clear
					</button>
				</div>
				<TimeInput
					locale="en-US"
					aria-label="Reminder"
					controller={time}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value">{String(value())}</Readout>
			</div>
		</DemoColumn>
	)
}
