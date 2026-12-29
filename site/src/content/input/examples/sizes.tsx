import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 320,
		maxWidth: '100%',
	},
})

export default function InputSizes() {
	return (
		<div {...stylex.attrs(s.column)}>
			<input aria-label="Default" placeholder="Default" {...input()} />
			<input
				aria-label="Compact"
				placeholder="Compact"
				{...input({ size: 'compact' })}
			/>
			<input
				aria-label="Pill"
				placeholder="Pill"
				{...input({ shape: 'pill' })}
			/>
		</div>
	)
}
