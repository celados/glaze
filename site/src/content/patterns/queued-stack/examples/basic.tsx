import { ChatMessage } from '@celados/glaze/chat-message'
import {
	createInputController,
	InputMessage,
	type InputMessageApi,
	type QueuedMessage,
} from '@celados/glaze/input-message'
import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import {
	collapsedStackHeight,
	QUEUE_CARD_H,
	QueuedStack,
} from '~/patterns/agents/queued-stack'

const s = stylex.create({
	page: {
		display: 'flex',
		width: '100%',
		maxWidth: 560,
		minHeight: 460,
		flexDirection: 'column',
		justifyContent: 'flex-end',
		gap: size.gap,
		color: colors.foreground,
	},
	transcript: { display: 'flex', flexDirection: 'column', gap: 8 },
	// The stack's containing block: its `bottom` is measured from the composer's bottom edge.
	dock: { position: 'relative' },
	end: { alignSelf: 'flex-start' },
	gutter: (height: number) => ({ paddingBottom: height }),
})

const seed = (): QueuedMessage[] => [
	{
		id: 'q1',
		text: 'Match these mockups',
		files: [
			new File(['Header, cards, chart'], 'mockup-notes.txt', {
				type: 'text/plain',
			}),
		],
	},
	{ id: 'q2', text: 'Tighten the spacing', files: [] },
	{
		id: 'q3',
		text: 'Audit the color contrast across the dashboard and suggest accessible token values',
		files: [],
	},
]

export default function QueuedStackBasic() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [queue, setQueue] = createSignal(seed())
	const [files, setFiles] = createSignal<File[]>([])
	const [sent, setSent] = createSignal(['Help me polish the dashboard design'])
	const [composerHeight, setComposerHeight] = createSignal(120)
	const controller = createInputController()
	let composer: InputMessageApi | undefined
	let host: HTMLDivElement | undefined
	// The stack sits just above the composer, however tall it grows.
	onSettled(() => {
		if (!host) return
		const observer = new ResizeObserver(() =>
			setComposerHeight(host!.offsetHeight),
		)
		observer.observe(host)
		return () => observer.disconnect()
	})
	const remove = (item: QueuedMessage) =>
		setQueue((list) => list.filter((entry) => entry.id !== item.id))
	return (
		<div {...stylex.attrs(s.page)}>
			{/* The collapsed pile floats over the transcript's tail; keep it clear. */}
			<div
				{...stylex.attrs(
					s.transcript,
					s.gutter(
						queue().length
							? collapsedStackHeight(queue().length, QUEUE_CARD_H) + 8
							: 0,
					),
				)}
			>
				<For each={sent()}>
					{(text) => (
						<ChatMessage from="user" entrance={false}>
							{text}
						</ChatMessage>
					)}
				</For>
			</div>
			<div {...stylex.attrs(s.dock)}>
				<QueuedStack
					queue={queue()}
					onQueueChange={setQueue}
					onEdit={(item) => {
						remove(item)
						controller.setValue(item.text)
						setFiles(item.files)
					}}
					onRemove={remove}
					onSteer={(item) => composer?.steer(item.id)}
					bottom={composerHeight() + 8}
				/>
				<div ref={host}>
					<InputMessage
						placeholder="Send while I’m responding to queue a message…"
						steer
						showQueue={false}
						controller={controller}
						files={files()}
						onFilesChange={setFiles}
						status={status()}
						queue={queue()}
						onQueueChange={setQueue}
						apiRef={(api) => (composer = api)}
						onStop={() => setStatus('idle')}
						onSend={(message) => {
							setSent((list) => [...list, message.text])
							setStatus('streaming')
						}}
					/>
				</div>
			</div>
			<button
				type="button"
				onClick={() => setStatus('idle')}
				{...button({ variant: 'secondary', size: 'compact' }, s.end)}
			>
				End response
			</button>
		</div>
	)
}
