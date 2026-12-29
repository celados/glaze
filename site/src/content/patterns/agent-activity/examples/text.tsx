import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import { AgentActivity } from '~/patterns/agents/agent-activity'

const s = stylex.create({
	root: { width: '100%', maxWidth: 512, minHeight: 240 },
})

const reasoning = [
	'Reading the request and separating the content model from its presentation.',
	'The activity shell can stay consistent while each event supplies its own compact renderer.',
	'Text remains freeform so partial tokens can update without recreating the surrounding timeline.',
	'As each sentence wraps, the stream moves upward through a single transform.',
	'Once the run finishes, the viewport switches to ordinary scrolling.',
].join('\n')

// Reasoning streamed at 90 characters a second. The frame's Replay
// (`replay: true`) mounts this afresh.
export default function AgentActivityText() {
	const [cursor, setCursor] = createSignal(0)
	createEffect(cursor, (value) => {
		if (value >= reasoning.length) return
		const timer = setTimeout(() => setCursor(value + 3), 33)
		return () => clearTimeout(timer)
	})
	return (
		<div {...stylex.attrs(s.root)}>
			<AgentActivity
				contentType="text"
				items={reasoning
					.slice(0, cursor())
					.split('\n')
					.filter(Boolean)
					.map((content, index) => ({
						id: `line-${index}`,
						type: 'text',
						content,
					}))}
				status={cursor() >= reasoning.length ? 'complete' : 'working'}
				duration={reasoning.length / 90}
				maxHeight={160}
			/>
		</div>
	)
}
