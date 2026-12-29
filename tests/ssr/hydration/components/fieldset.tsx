import { createSignal } from 'solid-js'

import {
	Field,
	FieldControl,
	FieldLabel,
} from '../../../../src/components/field'
import { FieldLegend, FieldSet } from '../../../../src/components/fieldset'

export const claim = '[data-slot^="field-"]'

export function Fixture() {
	const [disabled, setDisabled] = createSignal(true)
	return (
		<section data-testid="fieldsets">
			<button type="button" onClick={() => setDisabled((d) => !d)}>
				Toggle billing
			</button>
			<FieldSet disabled={disabled()}>
				<FieldLegend>Billing address</FieldLegend>
				<Field>
					<FieldLabel>Billing street</FieldLabel>
					<FieldControl />
				</Field>
			</FieldSet>
		</section>
	)
}
