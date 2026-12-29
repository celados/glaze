import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 320, maxWidth: '100%' } })

export default function InputBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<input
				type="email"
				placeholder="you@company.com"
				aria-label="Email"
				{...input()}
			/>
		</div>
	)
}
