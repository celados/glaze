import { Checkbox } from '@celados/glaze/checkbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', width: 288 },
})

export default function CheckboxLabeled() {
	return (
		<div {...stylex.props(s.column)}>
			<Checkbox label="Remember me" />
			<Checkbox label="Send a copy" defaultChecked />
			<Checkbox label="Select all" defaultChecked="indeterminate" />
			<Checkbox label="Archived" disabled defaultChecked />
		</div>
	)
}
