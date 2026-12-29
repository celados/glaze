import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import { TextCascade } from '~/patterns/effects/text-motion'

const s = stylex.create({
	text: {
		margin: 0,
		fontSize: 18,
		lineHeight: '28px',
		fontWeight: 500,
		color: colors.foreground,
	},
})

const phrases = ['Install skills', 'Open settings', 'Ship updates']

export default function TextCascadeExample() {
	const [index, setIndex] = createSignal(0)
	onSettled(() => {
		const timer = setInterval(
			() => setIndex((i) => (i + 1) % phrases.length),
			2400,
		)
		return () => clearInterval(timer)
	})
	return (
		<p {...stylex.attrs(s.text)}>
			<TextCascade text={phrases[index()]!} />
		</p>
	)
}
