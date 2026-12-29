import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import { TextReveal } from '~/patterns/effects/text-motion'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 32,
		textAlign: 'center',
	},
	text: { display: 'flex', flexDirection: 'column', gap: 8 },
	heading: {
		margin: 0,
		textWrap: 'balance',
		fontSize: { default: 36, '@media (min-width: 640px)': 48 },
		fontWeight: 600,
		lineHeight: 0.95,
		letterSpacing: '-0.04em',
		color: colors.foreground,
	},
	small: { fontSize: 14, lineHeight: '20px', color: colors.mutedForeground },
})

export default function TextRevealExample() {
	const [run, setRun] = createSignal(1)
	return (
		<div {...stylex.props(s.column)}>
			{/* A new key remounts the text, which replays the reveal. */}
			<Show when={run()} keyed>
				{(_run) => (
					<div {...stylex.props(s.text)}>
						<TextReveal
							as="h2"
							text={['Motion that feels', 'considered.']}
							class={stylex.props(s.heading).class}
						/>
						<TextReveal
							text="Word by word, with a soft blur."
							delay={0.9}
							stagger={0.05}
							blur={6}
							yOffset="20%"
							class={stylex.props(s.small).class}
						/>
					</div>
				)}
			</Show>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setRun((n) => n + 1)}
			>
				Replay
			</button>
		</div>
	)
}
