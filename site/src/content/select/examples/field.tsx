import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'

export default function SelectField() {
	return (
		<Field name="visibility">
			<FieldLabel>Visibility</FieldLabel>
			<Select
				required
				defaultValue="team"
				items={[
					{ value: 'team', label: 'Team' },
					{ value: 'private', label: 'Private' },
				]}
			>
				<SelectTrigger />
				<SelectContent />
			</Select>
			<FieldDescription>Who can see the project.</FieldDescription>
		</Field>
	)
}
