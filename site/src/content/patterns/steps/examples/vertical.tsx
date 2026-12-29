import * as stylex from '@stylexjs/stylex'

import { Steps } from '~/patterns/blocks/steps'

import { setupCompleted, setupSteps } from './data'

const s = stylex.create({ box: { width: 480 } })

export default function Vertical() {
	return (
		<div {...stylex.props(s.box)}>
			<Steps
				items={setupSteps}
				completed={setupCompleted}
				orientation="vertical"
				linear
				progress
			/>
		</div>
	)
}
