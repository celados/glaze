import * as stylex from '@stylexjs/stylex'

import { TiltCard } from '../../patterns/effects/tilt-card'
import { tiltStyles } from '../../patterns/effects/tilt-card/tilt'

export function TiltCardPreview() {
	return (
		<TiltCard preview>
			<div {...stylex.attrs(tiltStyles.label)}>Premium</div>
			<h3 {...stylex.attrs(tiltStyles.title)}>Tilt me</h3>
			<p {...stylex.attrs(tiltStyles.description)}>
				Move your cursor across the card to see 3D tilt + glare.
			</p>
		</TiltCard>
	)
}
