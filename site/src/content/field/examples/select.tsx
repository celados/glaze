import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const departments = [
	{ value: 'design', label: 'Design' },
	{ value: 'engineering', label: 'Engineering' },
	{ value: 'research', label: 'Research' },
]

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldSelect() {
	const [department, setDepartment] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Department</FieldLabel>
				<Select
					items={departments}
					value={department()}
					onValueChange={setDepartment}
					placeholder="Choose a department"
				>
					<SelectTrigger />
					<SelectContent />
				</Select>
				<FieldDescription>Where you spend most of your week.</FieldDescription>
			</Field>
		</div>
	)
}
