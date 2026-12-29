import { IconArrowRight } from '@celados/glaze/icons'
import { buttonStyle } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'

import { MagneticButton } from '~/patterns/effects/magnetic-button'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
	},
})

export default function MagneticButtons() {
	return (
		<div {...stylex.props(s.row)}>
			<MagneticButton strength={0.35} trailingIcon>
				Hover me
				<IconArrowRight {...buttonStyle().icon()} />
			</MagneticButton>
			<MagneticButton variant="secondary" strength={0.25}>
				Subtle pull
			</MagneticButton>
			<MagneticButton variant="tertiary" strength={0.5}>
				Strong pull
			</MagneticButton>
		</div>
	)
}
