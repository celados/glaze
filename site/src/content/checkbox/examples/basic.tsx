import { Checkbox } from '@celados/glaze/checkbox'
import { Field, FieldLabel } from '@celados/glaze/field'

export default function CheckboxBasic() {
	return (
		<Field orientation="horizontal">
			<Checkbox />
			<FieldLabel>Accept terms and conditions</FieldLabel>
		</Field>
	)
}
