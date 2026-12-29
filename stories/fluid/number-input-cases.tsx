import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '../../src/components/field'
import {
	createNumberInputController,
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
	NumberInputScrubArea,
} from '../../src/components/number-input'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Number Input on UI SDK (docs/ui-sdk-migration/components/number-input.md):
// each case is one of UI SDK's documented states with Glaze's look; the e2e
// is tests/storybook/number-input.spec.ts and
// tests/conformance/number-input.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: size.gap,
	},
	handle: { width: 12, textAlign: 'center', color: colors.mutedForeground },
})

/**
 * A Field: the label is the scrub handle, the box holds the step buttons; the
 * value and each commit are mirrored.
 */
export function NumberInputDefault() {
	const [value, setValue] = createSignal<number | null>(2)
	const [commit, setCommit] = createSignal('none')
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field>
					<NumberInput
						value={value()}
						min={1}
						max={10}
						onValueChange={(next) => setValue(next)}
						onValueCommit={(next, details) =>
							setCommit(`${String(next)} ${details.reason}`)
						}
					>
						<NumberInputScrubArea pixelsPerStep={4}>
							<FieldLabel>Tickets</FieldLabel>
						</NumberInputScrubArea>
						<NumberInputGroup>
							<NumberInputControl />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
					<FieldDescription>Drag the label to scrub.</FieldDescription>
				</Field>
				<Readout name="value">{String(value())}</Readout>
				<Readout name="commit">{commit()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** No step buttons: the input alone in the box, named by `aria-label`. */
export function NumberInputPlain() {
	return (
		<DemoColumn>
			<NumberInput defaultValue={12}>
				<NumberInputGroup>
					<NumberInputControl aria-label="Quantity" />
				</NumberInputGroup>
			</NumberInput>
		</DemoColumn>
	)
}

/** `format`: a currency in the locale, cents kept exact. */
export function NumberInputCurrency() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Price</FieldLabel>
				<NumberInput
					defaultValue={19.99}
					step={0.01}
					largeStep={1}
					min={0}
					format={{ style: 'currency', currency: 'USD' }}
					locale="en-US"
				>
					<NumberInputGroup>
						<NumberInputControl />
					</NumberInputGroup>
				</NumberInput>
			</Field>
		</DemoColumn>
	)
}

/** `locale="de-DE"`: the value reads and writes the German way. */
export function NumberInputLocale() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>Distance</FieldLabel>
				<NumberInput
					defaultValue={1234.5}
					step={0.1}
					locale="de-DE"
					format={{ maximumFractionDigits: 2 }}
				>
					<NumberInputGroup>
						<NumberInputControl />
					</NumberInputGroup>
				</NumberInput>
			</Field>
		</DemoColumn>
	)
}

const channels = [
	{ label: 'X position', handle: 'X', defaultValue: 120 },
	{ label: 'Y position', handle: 'Y', defaultValue: 48 },
	{ label: 'Width', handle: 'W', defaultValue: 320, min: 0 },
	{ label: 'Height', handle: 'H', defaultValue: 240, min: 0 },
]

/** A design tool's channels: a letter inside each box is its scrub handle. */
export function NumberInputChannels() {
	return (
		<DemoColumn>
			<div {...stylex.props(s.grid)}>
				<For each={channels}>
					{(channel) => (
						<NumberInput defaultValue={channel.defaultValue} min={channel.min}>
							<NumberInputGroup>
								<NumberInputScrubArea pixelsPerStep={1}>
									<span aria-hidden="true" {...stylex.props(s.handle)}>
										{channel.handle}
									</span>
								</NumberInputScrubArea>
								<NumberInputControl aria-label={channel.label} />
							</NumberInputGroup>
						</NumberInput>
					)}
				</For>
			</div>
		</DemoColumn>
	)
}

/** A field your code marks invalid: the danger ring and the error. */
export function NumberInputInvalid() {
	return (
		<DemoColumn>
			<Field invalid>
				<FieldLabel>Guests</FieldLabel>
				<NumberInput defaultValue={14} max={12}>
					<NumberInputGroup>
						<NumberInputControl />
						<NumberInputDecrement />
						<NumberInputIncrement />
					</NumberInputGroup>
				</NumberInput>
				<FieldError match>The room seats 12.</FieldError>
			</Field>
		</DemoColumn>
	)
}

/** Disabled (dimmed, unfocusable) and read-only (focusable, unchanged). */
export function NumberInputDisabled() {
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field>
					<FieldLabel>Disabled</FieldLabel>
					<NumberInput defaultValue={3} disabled>
						<NumberInputGroup>
							<NumberInputControl />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
				</Field>
				<Field>
					<FieldLabel>Read-only</FieldLabel>
					<NumberInput defaultValue={3} readOnly>
						<NumberInputGroup>
							<NumberInputControl />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
				</Field>
			</div>
		</DemoColumn>
	)
}

/**
 * A native form: `name` submits the number unformatted, `required` blocks an
 * empty one, Reset restores the default.
 */
export function NumberInputForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						[...new FormData(event.currentTarget)]
							.map(([name, value]) => `${name}=${String(value)}`)
							.join('&') || 'nothing',
					)
				}}
			>
				<Field>
					<FieldLabel>Age</FieldLabel>
					<NumberInput name="age" required min={18} max={120}>
						<NumberInputGroup>
							<NumberInputControl />
						</NumberInputGroup>
					</NumberInput>
					<FieldError match="valueMissing">Enter your age.</FieldError>
				</Field>
				<Field>
					<FieldLabel>Budget</FieldLabel>
					<NumberInput
						name="budget"
						defaultValue={1500}
						format={{ style: 'currency', currency: 'USD' }}
						locale="en-US"
					>
						<NumberInputGroup>
							<NumberInputControl />
						</NumberInputGroup>
					</NumberInput>
				</Field>
				<div {...stylex.props(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Continue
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

/** A controller steps the value from outside (`reason: 'imperative'`). */
export function NumberInputController() {
	const number = createNumberInputController()
	const [value, setValue] = createSignal<number | null>(5)
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<div {...stylex.props(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => number.increment({ large: true })}
					>
						Add ten
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => number.setValue(null)}
					>
						Empty
					</button>
				</div>
				<NumberInput
					controller={number}
					value={value()}
					onValueChange={(next) => setValue(next)}
				>
					<NumberInputGroup>
						<NumberInputControl aria-label="Count" />
					</NumberInputGroup>
				</NumberInput>
				<Readout name="value">{String(value())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** A Field's success tick after the input; right to left. */
export function NumberInputToned() {
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field success>
					<FieldLabel>Seats</FieldLabel>
					<NumberInput defaultValue={4}>
						<NumberInputGroup>
							<NumberInputControl />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
				</Field>
				<div dir="rtl">
					<Field>
						<FieldLabel>Right to left</FieldLabel>
						<NumberInput defaultValue={7}>
							<NumberInputGroup>
								<NumberInputControl />
								<NumberInputDecrement />
								<NumberInputIncrement />
							</NumberInputGroup>
						</NumberInput>
					</Field>
				</div>
			</div>
		</DemoColumn>
	)
}

/** Muted `suffix` text inside the box (non-Intl units such as `"shares"`). */
export function NumberInputSuffix() {
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field>
					<FieldLabel>Order size</FieldLabel>
					<NumberInput defaultValue={10} min={1}>
						<NumberInputGroup>
							<NumberInputControl suffix="shares" />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
				</Field>
				<Field>
					<FieldLabel>Timeout</FieldLabel>
					<NumberInput defaultValue={250} min={0} step={10}>
						<NumberInputGroup>
							<NumberInputControl suffix="ms" />
						</NumberInputGroup>
					</NumberInput>
				</Field>
			</div>
		</DemoColumn>
	)
}
