import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 320, maxWidth: '100%' } })

export default function InputDisabled() {
	return (
		<div {...stylex.props(s.column)}>
			<input
				placeholder="Read-only workspace"
				aria-label="Workspace"
				disabled
				{...input()}
			/>
		</div>
	)
}
