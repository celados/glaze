import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, onCleanup, Show } from 'solid-js'

import type { CitationItem } from '../../patterns/agents/citations'

import { StreamingResponse } from '../../patterns/agents/streaming-response'
import { ReplayButton } from './replay-button'

// StreamingResponse (patterns/agents) on a scripted stream, restored from
// 0b602f58^ stories/previews/agents-chat-preview.tsx.

const preview = stylex.create({
	root: { position: 'relative', height: 500, width: '100%', maxWidth: 576 },
})

const responseText =
	'A streaming response can preserve useful structure while the rest of the answer continues to arrive. Links, lists, and code remain readable without shifting the response. Set aria-busy while new content is still arriving.'
const responseSources: CitationItem[] = [
	{
		id: 'motion-react',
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
		id: 'react-rendering',
		title: 'Rendering elements',
		domain: 'react.dev',
		url: 'https://react.dev/learn/conditional-rendering',
	},
]

function StreamingResponseRun(props: { onReplay: () => void }) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const [cursor, setCursor] = createSignal(
		reduced.matches ? responseText.length : 0,
	)
	const [complete, setComplete] = createSignal(reduced.matches)
	let frame = 0
	let completionTimer: number | undefined
	onCleanup(() => {
		cancelAnimationFrame(frame)
		window.clearTimeout(completionTimer)
	})
	createEffect(
		() => 0,
		() => {
			if (reduced.matches) return
			const startedAt = performance.now()
			const stream = (now: number) => {
				const next = Math.min(
					responseText.length,
					Math.floor(((now - startedAt) / 1000) * 110),
				)
				setCursor(next)
				if (next < responseText.length) frame = requestAnimationFrame(stream)
				else completionTimer = window.setTimeout(() => setComplete(true), 450)
			}
			frame = requestAnimationFrame(stream)
		},
	)
	return (
		<StreamingResponse
			status={complete() ? 'complete' : 'streaming'}
			copyText={responseText}
			onCopy={() => undefined}
			onRetry={props.onReplay}
			sources={responseSources}
		>
			<p>{responseText.slice(0, cursor())}</p>
		</StreamingResponse>
	)
}

export function StreamingResponsePreview() {
	const [run, setRun] = createSignal(0)
	return (
		<div
			data-testid="agents-streaming-response-preview"
			{...stylex.attrs(preview.root)}
		>
			<Show when={run() + 1} keyed>
				{(_run) => <StreamingResponseRun onReplay={() => setRun(run() + 1)} />}
			</Show>
			<ReplayButton onClick={() => setRun(run() + 1)} />
		</div>
	)
}
