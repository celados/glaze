import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 384,
		maxWidth: '100%',
	},
})

export default function InputTextarea() {
	return (
		<div {...stylex.attrs(s.column)}>
			<textarea
				placeholder="Type your message here."
				aria-label="Message"
				{...input({ multiline: true })}
			/>
			<textarea
				aria-label="Bio"
				aria-invalid="true"
				value="Hi"
				{...input({ multiline: true })}
			/>
			<textarea
				placeholder="Comments are closed."
				aria-label="Comments"
				disabled
				{...input({ multiline: true })}
			/>
		</div>
	)
}
