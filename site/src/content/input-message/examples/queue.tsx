import { ChatMessage } from '@celados/glaze/chat-message'
import { InputMessage, type QueuedMessage } from '@celados/glaze/input-message'
import { button } from '@celados/glaze/stylex/button'
import { ThinkingIndicator } from '@celados/glaze/thinking-indicator'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show } from 'solid-js'

const s = stylex.create({
	demo: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
	transcript: { display: 'flex', flexDirection: 'column', gap: 8 },
	actions: { display: 'flex', justifyContent: 'flex-end' },
})

// Demo files, made in the browser: a mockup and the design notes.
const mockup = () =>
	new File(
		[
			`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#e0e7ff"/><rect x="48" y="48" width="160" height="384" rx="16" fill="#fff"/><rect x="232" y="48" width="360" height="176" rx="16" fill="#fff"/><rect x="232" y="256" width="360" height="176" rx="16" fill="#fff"/></svg>`,
		],
		'photo.svg',
		{ type: 'image/svg+xml' },
	)
const notes = () =>
	new File(['%PDF-1.4\n%%EOF\n'], 'design-notes.pdf', {
		type: 'application/pdf',
	})

type Turn = { from: 'user' | 'assistant'; text: string; files?: File[] }

export default function InputMessageQueue() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [chat, setChat] = createSignal<Turn[]>([
		{ from: 'user', text: 'Help me polish the dashboard design' },
	])
	const [queue, setQueue] = createSignal<QueuedMessage[]>([])
	// A reply mid-think with 3 messages queued, the first carrying files.
	onSettled(() => {
		setQueue([
			{ id: 'q1', text: 'Match these mockups', files: [mockup(), notes()] },
			{ id: 'q2', text: 'Tighten the spacing', files: [] },
			{
				id: 'q3',
				text: 'Audit the color contrast across the dashboard and suggest accessible token values',
				files: [],
			},
		])
	})
	const finish = () => {
		setChat((turns) => [...turns, { from: 'assistant', text: 'Done.' }])
		setStatus('idle')
	}
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.transcript)}>
				<For each={chat()}>
					{(turn) => (
						<ChatMessage from={turn.from} files={turn.files} entrance={false}>
							{turn.text}
						</ChatMessage>
					)}
				</For>
				<Show when={status() === 'streaming'}>
					<ChatMessage from="assistant" entrance={false}>
						<ThinkingIndicator showIcon={false} />
					</ChatMessage>
				</Show>
			</div>
			<InputMessage
				placeholder="Send while I’m responding to queue a message…"
				status={status()}
				queue={queue()}
				onQueueChange={(next) => setQueue(next)}
				onStop={() => finish()}
				onSend={(message) => {
					setChat((turns) => [
						...turns,
						{ from: 'user', text: message.text, files: message.files },
					])
					setStatus('streaming')
				}}
			/>
			<div {...stylex.props(s.actions)}>
				<button
					type="button"
					disabled={status() === 'idle'}
					onClick={() => finish()}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					End response
				</button>
			</div>
		</div>
	)
}
