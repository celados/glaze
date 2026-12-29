import { createSignal } from 'solid-js'

import {
	Field,
	FieldControl,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '../../../../src/components/field'
import { IconMail } from '../../../../src/components/icons'
import { Switch } from '../../../../src/components/switch'

export const claim = '[data-slot^="field"]'

export function Fixture() {
	const [invalid, setInvalid] = createSignal(true)
	return (
		<>
			{/*
			 * Fields (docs/ui-sdk-migration/components/field.md): the server writes the
			 * label's `for`, the control's `aria-labelledby` and `aria-describedby`, and
			 * an error the app marks invalid; a Switch joins its field (a Select in a
			 * Field is the contract's and Select's own fixture's).
			 * A native form submits before hydration and after it: the field's `name`,
			 * a required empty control blocking it natively, a disabled field left out.
			 */}
			<section data-testid="fields">
				<Field>
					<FieldLabel>Email</FieldLabel>
					<FieldControl type="email" icon={IconMail} />
					<FieldDescription>We only use it for receipts.</FieldDescription>
				</Field>
				<Field invalid={invalid() ? true : undefined}>
					<FieldLabel>Handle</FieldLabel>
					<FieldControl defaultValue="ada" onInput={() => setInvalid(false)} />
					<FieldError match={invalid()}>That handle is taken.</FieldError>
				</Field>
				<form id="field-prefs" name="field-prefs" action="/form-echo">
					<Field name="city">
						<FieldLabel>City</FieldLabel>
						<FieldControl defaultValue="Lisbon" />
					</Field>
					<Field name="company" disabled>
						<FieldLabel>Company</FieldLabel>
						<FieldControl defaultValue="Celados" />
					</Field>
					<Field name="mfa" orientation="horizontal">
						<Switch defaultChecked />
						<FieldLabel>Two-factor authentication</FieldLabel>
					</Field>
					<button type="submit">Save fields</button>
				</form>
			</section>
		</>
	)
}
