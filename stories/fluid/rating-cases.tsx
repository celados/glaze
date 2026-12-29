import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { createRatingController, Rating } from '../../src/components/rating'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Rating on UI SDK (docs/ui-sdk-migration/components/rating.md): each case is
// one of UI SDK's documented states with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** Whole stars, a default score, the value mirrored. */
export function RatingDefault() {
	const [value, setValue] = createSignal<number | null>(3)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<Rating
				aria-label="Stay"
				value={value()}
				onValueChange={(next, details) => {
					setValue(next)
					setReason(details.reason)
				}}
			/>
			<Readout name="value">{String(value())}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** `step={0.5}`: each half is its own radio. */
export function RatingHalf() {
	const [value, setValue] = createSignal<number | null>(3.5)
	return (
		<div {...stylex.props(s.column)}>
			<Rating
				aria-label="Food"
				step={0.5}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{String(value())}</Readout>
		</div>
	)
}

/**
 * Read-only: any score shows, as one image named by `getValueLabel` (an
 * `aria-label` would name it instead).
 */
export function RatingReadOnly() {
	return (
		<Rating
			readOnly
			defaultValue={4.2}
			getValueLabel={(value, max) => `${value} out of ${max} stars`}
		/>
	)
}

/** Disabled: dimmed, out of the tab order, unchanged. */
export function RatingDisabled() {
	return <Rating aria-label="Service" disabled defaultValue={2} />
}

/** `max={10}` and named scores. */
export function RatingTen() {
	return (
		<Rating
			aria-label="Difficulty"
			max={10}
			defaultValue={6}
			getValueLabel={(value, max) => `${value} of ${max}`}
		/>
	)
}

/** A native form: `name` submits the score, `required` blocks, Reset restores. */
export function RatingForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<form
			{...stylex.props(s.column)}
			onSubmit={(event) => {
				event.preventDefault()
				const entries = [...new FormData(event.currentTarget)].map(
					([name, value]) => `${name}=${String(value)}`,
				)
				setSubmitted(entries.join('&') || 'nothing')
			}}
		>
			<Rating aria-label="Overall" name="overall" required />
			<Rating
				aria-label="Value"
				name="value"
				defaultValue={4}
				getValueLabel={(value) => `Value ${value}`}
			/>
			<div {...stylex.props(s.row)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Send review
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</form>
	)
}

/** A controller sets the score from outside (`reason: 'imperative'`). */
export function RatingController() {
	const rating = createRatingController()
	const [value, setValue] = createSignal<number | null>(null)
	return (
		<div {...stylex.props(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => rating.setValue(5)}
			>
				Rate five
			</button>
			<Rating
				aria-label="Album"
				controller={rating}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{String(value())}</Readout>
		</div>
	)
}

/** Gold (`color="warning"`) and right to left. */
export function RatingToned() {
	return (
		<div {...stylex.props(s.column)}>
			<Rating aria-label="Gold" color="warning" defaultValue={4} />
			<div dir="rtl">
				<Rating aria-label="Right to left" step={0.5} defaultValue={2.5} />
			</div>
		</div>
	)
}
