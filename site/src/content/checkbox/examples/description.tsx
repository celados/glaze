import { Checkbox } from '@celados/glaze/checkbox'
import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: 320, maxWidth: '100%' },
})

export default function CheckboxDescription() {
	return (
		<div {...stylex.props(s.column)}>
			<Field orientation="horizontal">
				<Checkbox defaultChecked />
				<FieldLabel>Product updates</FieldLabel>
				<FieldDescription>One email a month, never more.</FieldDescription>
			</Field>
		</div>
	)
}
