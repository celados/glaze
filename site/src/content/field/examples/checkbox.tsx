import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { FieldLegend, FieldSet } from '@celados/glaze/fieldset'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldCheckbox() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldSet>
				<FieldLegend variant="label">Notify me about</FieldLegend>
				<FieldGroup>
					<Field orientation="horizontal">
						<Checkbox defaultChecked />
						<FieldLabel>Replies to my comments</FieldLabel>
					</Field>
					<Field orientation="horizontal">
						<Checkbox />
						<FieldLabel>Mentions</FieldLabel>
						<FieldDescription>
							Only from people in your workspace.
						</FieldDescription>
					</Field>
				</FieldGroup>
			</FieldSet>
		</div>
	)
}
