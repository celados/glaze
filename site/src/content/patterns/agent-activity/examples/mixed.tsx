import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import {
	AgentActivity,
	type AgentActivityItem,
} from '~/patterns/agents/agent-activity'

const s = stylex.create({
	root: { width: '100%', maxWidth: 512, minHeight: 300 },
})

const brief = {
	id: 'brief',
	type: 'step',
	label: 'Reading the launch brief',
} as const
const search: AgentActivityItem = {
	id: 'search',
	type: 'search',
	query: 'independent coffee roasters in Portland',
	results: [
		{ id: 'heart', title: 'Heart Coffee', domain: 'heartroasters.com' },
		{ id: 'coava', title: 'Coava Coffee', domain: 'coavacoffee.com' },
	],
	moreCount: 5,
}
// What the run has streamed by each tick.
const frames: AgentActivityItem[][] = [
	[{ ...brief, status: 'active' }],
	[
		{ ...brief, status: 'complete' },
		{ ...search, results: [] },
	],
	[{ ...brief, status: 'complete' }, search],
	[
		{ ...brief, status: 'complete' },
		search,
		{ id: 'read', type: 'tool', action: 'read', target: 'campaign-notes.md' },
		{
			id: 'edit',
			type: 'tool',
			action: 'edit',
			target: 'launch-plan.ts',
			additions: 42,
			deletions: 8,
		},
	],
]

// A fake run: a frame every second, then complete. The frame's Replay
// (`replay: true`) mounts this afresh.
export default function AgentActivityMixed() {
	const [tick, setTick] = createSignal(0)
	createEffect(tick, (value) => {
		if (value >= frames.length) return
		const timer = setTimeout(() => setTick(value + 1), 1000)
		return () => clearTimeout(timer)
	})
	return (
		<div {...stylex.props(s.root)}>
			<AgentActivity
				items={frames[Math.min(tick(), frames.length - 1)]}
				status={tick() >= frames.length ? 'complete' : 'working'}
				duration={4}
				maxHeight={220}
			/>
		</div>
	)
}
