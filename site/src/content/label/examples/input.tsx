import { Label } from '@celados/glaze/label'
import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 280 },
})

export default function LabelInput() {
	return (
		<div {...stylex.props(s.stack)}>
			<Label for="label-email">Email</Label>
			<input id="label-email" type="email" {...input()} />
		</div>
	)
}
