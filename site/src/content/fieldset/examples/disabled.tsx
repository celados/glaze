import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { FieldLegend, FieldSet } from '@celados/glaze/fieldset'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 384,
		maxWidth: '100%',
	},
})

export default function FieldsetDisabled() {
	const [same, setSame] = createSignal(true)
	return (
		<div {...stylex.attrs(s.column)}>
			<Checkbox
				label="Billing same as shipping"
				checked={same()}
				onCheckedChange={(checked) => setSame(checked === true)}
			/>
			<FieldSet disabled={same()}>
				<FieldLegend>Billing address</FieldLegend>
				<FieldGroup>
					<Field name="billing-street">
						<FieldLabel>Street address</FieldLabel>
						<FieldControl defaultValue="1 Infinite Loop" />
					</Field>
					<Field name="billing-city">
						<FieldLabel>City</FieldLabel>
						<FieldControl defaultValue="Cupertino" />
					</Field>
				</FieldGroup>
			</FieldSet>
		</div>
	)
}
