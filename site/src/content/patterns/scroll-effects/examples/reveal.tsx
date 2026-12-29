import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { ScrollReveal } from '~/patterns/effects/scroll-effects'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 'min(100%, 360px)',
	},
	row: {
		padding: 16,
		borderRadius: 12,
		backgroundColor: colors.card,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		fontSize: typography.fontSize3,
	},
})

const steps = [
	'Plan the release',
	'Write the notes',
	'Tag the build',
	'Ship it',
]

export default function ScrollRevealExample() {
	return (
		<div {...stylex.props(s.column)}>
			<For each={steps}>
				{(step, index) => (
					<ScrollReveal y={24} blur={6} delay={index() * 0.08} once={false}>
						<div {...stylex.props(s.row)}>{step}</div>
					</ScrollReveal>
				)}
			</For>
		</div>
	)
}
