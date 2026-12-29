import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, Show } from 'solid-js'

import { agentStyles as s } from '../../patterns/agents/agents-styles'
import {
	Citation,
	Citations,
	type CitationItem,
} from '../../patterns/agents/citations'
const citationItems: CitationItem[] = [
	{
		id: 'motion',
		title: 'Motion documentation',
		domain: 'motion.dev',
		url: 'https://motion.dev/docs/react',
	},
	{
		id: 'wai',
		title: 'WAI accessibility patterns',
		domain: 'w3.org',
		url: 'https://www.w3.org/WAI/ARIA/apg/',
	},
	{
		id: 'react',
		title: 'React documentation',
		domain: 'react.dev',
		url: 'https://react.dev/learn',
	},
]
function CitationsDemo() {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
	const [visible, setVisible] = createSignal(reduced ? citationItems.length : 0)
	createEffect(
		() => reduced,
		(reduce) => {
			if (reduce) return
			const timers = citationItems.map((_, index) =>
				window.setTimeout(() => setVisible(index + 1), 500 + index * 700),
			)
			return () => timers.forEach(window.clearTimeout)
		},
	)
	return (
		<div {...stylex.props(s.citationsDemo)}>
			<p {...stylex.props(s.citationsIntro)}>
				Use layout-aware motion for newly appended results{' '}
				<Citation citationId="motion" index={1} idPrefix="preview-source" /> and
				preserve accessible disclosure behavior{' '}
				<Citation citationId="wai" index={2} idPrefix="preview-source" /> as the
				list grows.
			</p>
			<Citations
				idPrefix="preview-source"
				citations={citationItems.slice(0, visible())}
				defaultOpen
			/>
		</div>
	)
}
export function CitationsPreview() {
	const [run, setRun] = createSignal(1)
	return (
		<div {...stylex.props(s.citationsPreview)}>
			<Show when={run()} keyed>
				{(_run) => <CitationsDemo />}
			</Show>
			<button
				type="button"
				onClick={() => setRun(run() + 1)}
				{...stylex.props(s.agentReplay)}
			>
				Replay
			</button>
		</div>
	)
}
