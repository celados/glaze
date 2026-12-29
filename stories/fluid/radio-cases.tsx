import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	createRadioGroupController,
	Radio,
	RadioGroup,
} from '../../src/components/radio'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// RadioGroup on UI SDK (docs/ui-sdk-migration/components/radio.md): each case
// is one of UI SDK's documented states with Glaze's look.

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		width: 280,
	},
	wideColumn: {
		display: 'flex',
		flexDirection: 'column',
		gap: 20,
		width: 420,
	},
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

const contact = [
	{ value: 'email', label: 'Email' },
	{ value: 'sms', label: 'Text message' },
	{ value: 'call', label: 'Phone call' },
] as const

/** A named group with a default value; the value mirrors into the page. */
export function RadioBasic() {
	const [value, setValue] = createSignal<string | null>('email')
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.attrs(s.column)}>
			<RadioGroup
				aria-label="Contact method"
				value={value()}
				onValueChange={(next, details) => {
					setValue(next)
					setReason(details.reason)
				}}
			>
				<For each={contact}>
					{(item, index) => (
						<Radio index={index()} value={item.value} label={item.label} />
					)}
				</For>
			</RadioGroup>
			<Readout name="value">{value() ?? 'none'}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** A disabled radio the arrows skip, and a whole disabled group. */
export function RadioDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<RadioGroup aria-label="Plan" defaultValue="free">
				<Radio index={0} value="free" label="Free" />
				<Radio index={1} value="team" label="Team" disabled />
				<Radio index={2} value="enterprise" label="Enterprise" />
			</RadioGroup>
			<RadioGroup aria-label="Region" disabled defaultValue="eu">
				<Radio index={0} value="eu" label="Europe" />
				<Radio index={1} value="us" label="United States" />
			</RadioGroup>
		</div>
	)
}

/** `readOnly`: focusable and submitted, never changed. */
export function RadioReadOnly() {
	return (
		<RadioGroup aria-label="Billing" readOnly defaultValue="yearly">
			<Radio index={0} value="monthly" label="Monthly" />
			<Radio index={1} value="yearly" label="Yearly" />
		</RadioGroup>
	)
}

/**
 * A native form: `name` submits the checked value, `required` blocks an empty
 * group, and Reset returns to `defaultValue` (reason `reset`).
 */
export function RadioForm() {
	const [submitted, setSubmitted] = createSignal('none')
	const [reason, setReason] = createSignal('none')
	return (
		<form
			{...stylex.attrs(s.column)}
			onSubmit={(event) => {
				event.preventDefault()
				const entries = [...new FormData(event.currentTarget)].map(
					([name, value]) => `${name}=${String(value)}`,
				)
				setSubmitted(entries.join('&') || 'nothing')
			}}
		>
			<RadioGroup
				aria-label="Size"
				name="size"
				defaultValue="m"
				onValueChange={(_, details) => setReason(details.reason)}
			>
				<Radio index={0} value="s" label="Small" />
				<Radio index={1} value="m" label="Medium" />
			</RadioGroup>
			<RadioGroup aria-label="Delivery" name="delivery" required>
				<Radio index={0} value="standard" label="Standard" />
				<Radio index={1} value="express" label="Express" />
			</RadioGroup>
			<div {...stylex.attrs(s.row)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Order
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
			<Readout name="reason">{reason()}</Readout>
		</form>
	)
}

/** A controller checks a radio from outside (`reason: 'imperative'`). */
export function RadioController() {
	const theme = createRadioGroupController()
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => theme.setValue('dark')}
			>
				Use dark
			</button>
			<RadioGroup
				aria-label="Theme"
				controller={theme}
				value={value()}
				onValueChange={(next) => setValue(next)}
			>
				<Radio index={0} value="light" label="Light" />
				<Radio index={1} value="dark" label="Dark" />
			</RadioGroup>
			<Readout name="value">{value() ?? 'none'}</Readout>
		</div>
	)
}

/** The dot per accent. */
export function RadioToned() {
	return (
		<div {...stylex.attrs(s.row)}>
			<RadioGroup aria-label="Brand" defaultValue="a">
				<Radio index={0} value="a" label="Brand" />
			</RadioGroup>
			<RadioGroup aria-label="Danger" color="danger" defaultValue="a">
				<Radio index={0} value="a" label="Danger" />
			</RadioGroup>
			<RadioGroup aria-label="Success" color="success" defaultValue="a">
				<Radio index={0} value="a" label="Success" />
			</RadioGroup>
		</div>
	)
}

const plans = [
	{
		value: 'starter',
		label: 'Starter',
		description: 'Free for personal projects and prototypes.',
		shortcut: '1',
	},
	{
		value: 'pro',
		label: 'Pro',
		badge: 'Recommended',
		description: '$20 per month for growing teams and shared workspaces.',
		shortcut: '2',
	},
	{
		value: 'enterprise',
		label: 'Enterprise',
		description: 'Dedicated support, SSO and custom billing.',
		shortcut: '3',
	},
] as const

/**
 * Choice-card rows (`variant="card"`): title, one-line description, inline
 * badge after the title, and a trailing keycap that swaps to a tick when
 * checked (plus choice cards with the default radio circle and a branded group).
 */
export function RadioChoiceCard() {
	const [plan, setPlan] = createSignal<string | null>('pro')
	return (
		<div {...stylex.attrs(s.wideColumn)}>
			<RadioGroup
				variant="card"
				aria-label="Plan"
				value={plan()}
				onValueChange={(next) => setPlan(next)}
			>
				<For each={plans}>
					{(item, index) => (
						<Radio
							index={index()}
							value={item.value}
							label={item.label}
							badge={'badge' in item ? item.badge : undefined}
							description={item.description}
							shortcut={item.shortcut}
						/>
					)}
				</For>
			</RadioGroup>
			<RadioGroup
				variant="card"
				color="info"
				aria-label="Deployment region"
				defaultValue="us"
			>
				<Radio
					index={0}
					value="us"
					label="United States"
					badge="Low latency"
					description="Primary edge cluster in Ashburn, Virginia."
					aria-describedby="us-region-note"
				/>
				<Radio
					index={1}
					value="eu"
					label="Europe"
					description="EU-resident storage in Frankfurt."
				/>
				<Radio
					index={2}
					value="ap"
					label="Asia Pacific"
					description="Available on Enterprise plans."
					disabled
				/>
			</RadioGroup>
			<span id="us-region-note" hidden>
				Included in all plans.
			</span>
			<Readout name="plan">{plan() ?? 'none'}</Readout>
		</div>
	)
}
