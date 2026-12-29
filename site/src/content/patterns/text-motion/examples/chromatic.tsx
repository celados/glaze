import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { ChromaticTextReveal } from '~/patterns/effects/text-motion'

const s = stylex.create({
	container: {
		containerType: 'inline-size',
		display: 'flex',
		width: '100%',
		justifyContent: 'center',
	},
	text: {
		flexShrink: 0,
		fontWeight: 500,
		letterSpacing: '-0.04em',
		color: colors.foreground,
		fontSize: 'clamp(1.25rem, 7.8cqw, 3rem)',
	},
})

export default function ChromaticTextRevealExample() {
	return (
		<div {...stylex.attrs(s.container)}>
			<ChromaticTextReveal
				prefix="Motion that feels"
				words={['natural.', 'intentional.', 'alive.']}
				startOnView={false}
				class={stylex.attrs(s.text).class}
			/>
		</div>
	)
}
