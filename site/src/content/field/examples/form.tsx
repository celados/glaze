import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldControl,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { FieldLegend, FieldSet } from '@celados/glaze/fieldset'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

const stages = [
	'Pre-seed',
	'Seed',
	'Series A',
	'Series B',
	'Series C+',
	'Public',
].map((stage) => ({ value: stage, label: stage }))

const s = stylex.create({
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 384,
		maxWidth: '100%',
	},
	submit: { width: '100%' },
})

export default function FieldForm() {
	const [sent, setSent] = createSignal(false)
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				setSent(true)
			}}
		>
			<FieldSet>
				<FieldLegend>Request to join</FieldLegend>
				<FieldDescription>
					We read every request before the event.
				</FieldDescription>
				<FieldGroup>
					<Field name="company">
						<FieldLabel>Company</FieldLabel>
						<FieldControl required />
						<FieldError match="valueMissing">Company is required</FieldError>
					</Field>
					<Field name="email">
						<FieldLabel>Work email address</FieldLabel>
						<FieldControl type="email" required placeholder="you@company.com" />
						<FieldError match="valueMissing">Work email is required</FieldError>
						<FieldError match="typeMismatch">
							Enter a valid email address
						</FieldError>
					</Field>
					<Field name="stage">
						<FieldLabel>What stage is your company at?</FieldLabel>
						<Select items={stages} placeholder="Select an option">
							<SelectTrigger />
							<SelectContent />
						</Select>
					</Field>
					<Field name="conduct" orientation="horizontal">
						<Checkbox required />
						<FieldLabel>I agree to the code of conduct</FieldLabel>
						<FieldError match="valueMissing">
							Required to join the event
						</FieldError>
					</Field>
					<Field name="notes">
						<FieldLabel>
							Is there anything else you'd like us to know?
						</FieldLabel>
						<FieldControl render={(props) => <textarea {...props} />} />
					</Field>
				</FieldGroup>
			</FieldSet>
			<button type="submit" {...button({}, s.submit)}>
				Request to Join
			</button>
			<Show when={sent()}>
				<p role="status">Request sent.</p>
			</Show>
		</form>
	)
}
