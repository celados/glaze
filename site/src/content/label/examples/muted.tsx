import { Label } from '@celados/glaze/label'
import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 280 },
})

export default function LabelMuted() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label for="label-project" muted>
				Project name
			</Label>
			<input id="label-project" {...input()} />
		</div>
	)
}
