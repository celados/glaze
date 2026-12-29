import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import type { CitationItem } from '~/patterns/agents/citations'
import { StreamingResponse } from '~/patterns/agents/streaming-response'

const s = stylex.create({
	root: { width: '100%', maxWidth: 520, minHeight: 280 },
})

const text =
	'A streaming response can preserve useful structure while the rest of the answer continues to arrive. Links, lists, and code remain readable without shifting the response. Set aria-busy while new content is still arriving.'

const sources: CitationItem[] = [
	{
		id: 'motion',
		title: 'Motion for React',
		domain: 'motion.dev',
		url: 'https://motion.dev/docs/react',
	},
	{
		id: 'aria-busy',
		title: 'ARIA live regions',
		domain: 'developer.mozilla.org',
		url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy',
	},
	{
		id: 'rendering',
		title: 'Rendering elements',
		domain: 'react.dev',
		url: 'https://react.dev/learn/conditional-rendering',
	},
]

// A fake token stream: a few characters every frame-ish tick, then complete.
// The frame's Replay (`replay: true`) mounts this afresh.
export default function StreamingResponseBasic() {
	const [cursor, setCursor] = createSignal(0)
	createEffect(cursor, (value) => {
		if (value >= text.length) return
		const timer = setTimeout(() => setCursor(value + 4), 30)
		return () => clearTimeout(timer)
	})
	return (
		<div {...stylex.attrs(s.root)}>
			<StreamingResponse
				status={cursor() >= text.length ? 'complete' : 'streaming'}
				copyText={text}
				onRetry={() => setCursor(0)}
				sources={sources}
			>
				<p>{text.slice(0, cursor())}</p>
			</StreamingResponse>
		</div>
	)
}
