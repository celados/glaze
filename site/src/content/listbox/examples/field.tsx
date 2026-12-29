import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import { Listbox } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

const topics = [
	{ value: 'comments', label: 'Comments' },
	{ value: 'mentions', label: 'Mentions' },
	{ value: 'reactions', label: 'Reactions' },
	{ value: 'sign-ins', label: 'New sign-ins', disabled: true },
	{ value: 'billing', label: 'Billing' },
]

export default function ListboxField() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field name="topic">
				<FieldLabel>Topic</FieldLabel>
				<Listbox items={topics} defaultValue="reactions" />
				<FieldDescription>What we email you about.</FieldDescription>
			</Field>
		</div>
	)
}
