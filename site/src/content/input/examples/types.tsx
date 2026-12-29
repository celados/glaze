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

export default function InputTypes() {
	return (
		<div {...stylex.attrs(s.column)}>
			<input
				type="password"
				placeholder="Password"
				aria-label="Password"
				{...input()}
			/>
			<input
				type="number"
				placeholder="Seats"
				min={1}
				aria-label="Seats"
				{...input()}
			/>
			<input type="file" aria-label="Attachment" {...input()} />
		</div>
	)
}
