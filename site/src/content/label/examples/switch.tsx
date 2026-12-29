import { Label } from '@celados/glaze/label'
import { Switch } from '@celados/glaze/switch'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
	row: { display: 'flex', alignItems: 'center', gap: 8 },
})

export default function LabelSwitch() {
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<Switch id="label-updates" />
				<Label for="label-updates">Email me product updates</Label>
			</div>
			<Label>
				<Switch />
				Dark mode
			</Label>
		</div>
	)
}
