import {
	Field,
	FieldControl,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { FieldLegend, FieldSet } from '@celados/glaze/fieldset'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: 384, maxWidth: '100%' },
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: 16,
	},
})

export default function FieldsetAddress() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldSet>
				<FieldLegend>Address</FieldLegend>
				<FieldDescription>
					We need your address to deliver your order.
				</FieldDescription>
				<FieldGroup>
					<Field name="street">
						<FieldLabel>Street address</FieldLabel>
						<FieldControl
							autocomplete="street-address"
							placeholder="123 Main St"
						/>
					</Field>
					<div {...stylex.attrs(s.grid)}>
						<Field name="city">
							<FieldLabel>City</FieldLabel>
							<FieldControl autocomplete="address-level2" placeholder="Paris" />
						</Field>
						<Field name="postal-code">
							<FieldLabel>Postal code</FieldLabel>
							<FieldControl autocomplete="postal-code" placeholder="75001" />
						</Field>
					</div>
				</FieldGroup>
			</FieldSet>
		</div>
	)
}
