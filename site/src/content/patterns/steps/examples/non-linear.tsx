import * as stylex from '@stylexjs/stylex'

import { Steps } from '~/patterns/blocks/steps'

import { setupCompleted, setupSteps } from './data'

const s = stylex.create({ box: { width: 480 } })

// Invite waits for the workspace to exist: it cannot be pressed, but Next
// still reaches it.
const items = setupSteps.map((item, index) =>
	index === 2 ? { ...item, disabled: true } : item,
)

export default function NonLinear() {
	return (
		<div {...stylex.attrs(s.box)}>
			<Steps items={items} completed={setupCompleted} defaultStep={1} />
		</div>
	)
}
