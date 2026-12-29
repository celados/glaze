import { CheckboxGroup, CheckboxItem } from '@celados/glaze/checkbox'
import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { FieldLegend, FieldSet } from '@celados/glaze/fieldset'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldsetNested() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldSet>
				<FieldLegend>Profile</FieldLegend>
				<FieldGroup>
					<Field name="display-name">
						<FieldLabel>Display name</FieldLabel>
						<FieldControl defaultValue="Ada" />
					</Field>
					<FieldSet>
						<FieldLegend variant="label">Notifications</FieldLegend>
						<CheckboxGroup name="notify" defaultValue={['mentions']}>
							<CheckboxItem index={0} value="mentions" label="Mentions" />
							<CheckboxItem index={1} value="follows" label="New followers" />
						</CheckboxGroup>
					</FieldSet>
				</FieldGroup>
			</FieldSet>
		</div>
	)
}
