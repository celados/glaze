import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { Switch } from '@celados/glaze/switch'
import * as stylex from '@stylexjs/stylex'

const languages = [
	{ value: 'en', label: 'English' },
	{ value: 'fr', label: 'Français' },
]

const s = stylex.create({ column: { width: 480, maxWidth: '100%' } })

export default function FieldHorizontal() {
	return (
		<div {...stylex.props(s.column)}>
			<FieldGroup>
				<Field orientation="horizontal">
					<FieldLabel>Language</FieldLabel>
					<FieldDescription>
						Used across the app and in emails.
					</FieldDescription>
					<Select items={languages} defaultValue="en">
						<SelectTrigger />
						<SelectContent />
					</Select>
				</Field>
				<Field orientation="horizontal">
					<Checkbox />
					<FieldLabel>Remember me</FieldLabel>
				</Field>
				<Field orientation="responsive">
					<FieldLabel>Notifications</FieldLabel>
					<FieldDescription>Push alerts on this device.</FieldDescription>
					<Switch />
				</Field>
			</FieldGroup>
		</div>
	)
}
