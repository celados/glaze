import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', gap: 8, width: 384, maxWidth: '100%' },
	grow: { flexGrow: 1, minWidth: 0 },
})

export default function InputButton() {
	return (
		<form {...stylex.attrs(s.row)} onSubmit={(event) => event.preventDefault()}>
			<input
				type="email"
				placeholder="you@company.com"
				aria-label="Email"
				{...input({}, s.grow)}
			/>
			<button type="submit" {...button()}>
				Subscribe
			</button>
		</form>
	)
}
