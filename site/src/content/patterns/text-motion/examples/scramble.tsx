import { button } from '@celados/glaze/stylex/button'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { TextScramble } from '~/patterns/effects/text-motion'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 32,
	},
	text: {
		fontFamily: font.mono,
		fontSize: 20,
		lineHeight: '28px',
		fontWeight: 500,
		color: colors.foreground,
	},
})

const phrases = [
	'Inspecting the repository',
	'Running the checks',
	'Preparing the update',
]

export default function TextScrambleExample() {
	const [index, setIndex] = createSignal(0)
	return (
		<div {...stylex.attrs(s.column)}>
			<TextScramble
				text={phrases[index()]!}
				class={stylex.attrs(s.text).class}
			/>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setIndex((i) => (i + 1) % phrases.length)}
			>
				Next phrase
			</button>
		</div>
	)
}
