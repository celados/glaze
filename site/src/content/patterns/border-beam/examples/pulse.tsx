import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { BorderBeam } from '~/patterns/effects/border-beam'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 40,
	},
	card: {
		padding: 24,
		borderRadius: 16,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
	},
})

export default function BorderBeamPulse() {
	return (
		<div {...stylex.attrs(s.row)}>
			<BorderBeam variant="pulse-inner" tone="ocean">
				<div {...stylex.attrs(s.card)}>Inner glow</div>
			</BorderBeam>
			<BorderBeam variant="pulse-outside" tone="sunset">
				<div {...stylex.attrs(s.card)}>Outer glow</div>
			</BorderBeam>
		</div>
	)
}
