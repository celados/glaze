import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import {
	collapsedStackHeight,
	QUEUE_CARD_H,
	QueuedStack,
} from '../../patterns/agents/queued-stack'
import { ChatMessage } from '../../src/components/chat-message'
import {
	createInputController,
	InputMessage,
	type InputMessageApi,
	type QueuedMessage,
} from '../../src/components/input-message'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { sampleFiles } from '../fluid/input-message-cases'
import { Readout } from '../fluid/input-story'
import { previewFlag } from './preview-story'

// QueuedStack (patterns/agents/queued-stack.tsx) floating above an InputMessage
// that streams: the composer owns the queue (`showQueue={false}` leaves the rows
// to the stack), a submit queues, the stack edits, removes, reorders and sends a
// card now through the composer's `apiRef` API.

const s = stylex.create({
	page: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		gap: size.gap,
		width: 560,
		maxWidth: '100%',
		minHeight: 460,
		color: colors.foreground,
	},
	transcript: { display: 'flex', flexDirection: 'column', gap: 8 },
	// The stack's containing block: its `bottom` is measured from the
	// composer's bottom edge, so nothing sits below the composer in here.
	dock: { position: 'relative' },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

const seed = (): QueuedMessage[] => [
	{ id: 'q1', text: 'Match these mockups', files: [sampleFiles()[0]!] },
	{ id: 'q2', text: 'Tighten the spacing', files: [] },
	{
		id: 'q3',
		text: 'Audit the color contrast across the dashboard and suggest accessible token values',
		files: [],
	},
]

const longSeed = (): QueuedMessage[] => [
	...seed(),
	{ id: 'q4', text: 'Check dark mode token contrast on badges', files: [] },
	{ id: 'q5', text: 'Verify focus ring offset on compact buttons', files: [] },
	{
		id: 'q6',
		text: 'Add RTL arrow-key coverage to the toolbar spec',
		files: [],
	},
	{
		id: 'q7',
		text: 'Trim unused exports from the chart kit barrel',
		files: [],
	},
	{
		id: 'q8',
		text: 'Confirm ScrollArea fade masks at top and bottom',
		files: [],
	},
	{ id: 'q9', text: 'Update release notes for beta.27', files: [] },
	{
		id: 'q10',
		text: 'Review mobile hit targets under coarse pointer',
		files: [],
	},
	{
		id: 'q11',
		text: 'Run hydration checks against production build',
		files: [],
	},
	{ id: 'q12', text: 'Publish updated Glaze skill catalog', files: [] },
]

export function QueuedStackPreview() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [queue, setQueue] = createSignal<QueuedMessage[]>(
		previewFlag('long') ? longSeed() : seed(),
	)
	const [files, setFiles] = createSignal<File[]>([])
	const [sent, setSent] = createSignal<string[]>([
		'Help me polish the dashboard design',
	])
	const [reason, setReason] = createSignal('none')
	const [composerHeight, setComposerHeight] = createSignal(120)
	// `no-steer`: the stack without Send now (no `onSteer`).
	const withSteer = !previewFlag('no-steer')
	// `localized`: every label through its formatter or label prop (French).
	const fr = previewFlag('localized')
	const labels = fr
		? {
				listLabel: 'Messages en attente',
				collapseLabel: 'Réduire les messages en attente',
				collapseTooltip: 'Réduire',
				editLabel: 'Modifier',
				removeLabel: 'Retirer',
				steerLabel: 'Envoyer maintenant',
				countLabel: (n: number) =>
					`${n} message${n === 1 ? '' : 's'} en attente`,
				itemLabel: (i: number, n: number, label: string) =>
					`Message en attente ${i} sur ${n} : ${label}`,
				attachmentCountLabel: (n: number) =>
					`${n} pièce${n === 1 ? '' : 's'} jointe${n === 1 ? '' : 's'}`,
			}
		: {}
	const controller = createInputController()
	let composer: InputMessageApi | undefined
	let host: HTMLDivElement | undefined
	onSettled(() => {
		if (!host) return
		const observer = new ResizeObserver(() =>
			setComposerHeight(host!.offsetHeight),
		)
		observer.observe(host)
		setComposerHeight(host.offsetHeight)
		return () => observer.disconnect()
	})
	const remove = (item: QueuedMessage) =>
		setQueue((list) => list.filter((entry) => entry.id !== item.id))
	return (
		<div {...stylex.props(s.page)}>
			{/* The stack floats over the transcript's tail, as over a scrolled
			    message list; the transcript keeps the collapsed pile clear. */}
			<div
				{...stylex.props(s.transcript)}
				style={{
					'padding-bottom': `${queue().length ? collapsedStackHeight(queue().length, QUEUE_CARD_H) + 8 : 0}px`,
				}}
			>
				<For each={sent()}>
					{(text) => (
						<ChatMessage from="user" entrance={false}>
							{text}
						</ChatMessage>
					)}
				</For>
			</div>
			<div {...stylex.props(s.dock)}>
				<QueuedStack
					queue={queue()}
					onQueueChange={setQueue}
					onEdit={(item) => {
						remove(item)
						controller.setValue(item.text)
						setFiles(item.files)
					}}
					onRemove={remove}
					onSteer={withSteer ? (item) => composer?.steer(item.id) : undefined}
					bottom={composerHeight() + 8}
					{...labels}
				/>
				<div ref={host}>
					<InputMessage
						placeholder="Send while I’m responding to queue a message…"
						steer
						steerLabel={fr ? 'Envoyer maintenant' : undefined}
						fieldLabel={fr ? 'Votre message' : undefined}
						showQueue={false}
						controller={controller}
						files={files()}
						onFilesChange={setFiles}
						status={status()}
						queue={queue()}
						onQueueChange={setQueue}
						apiRef={(api) => (composer = api)}
						onStop={() => setStatus('idle')}
						onSend={(message, details) => {
							setReason(details.reason)
							setSent((list) => [...list, message.text])
							setStatus('streaming')
						}}
					/>
				</div>
			</div>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					onClick={() => setStatus('idle')}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					End response
				</button>
			</div>
			<Readout name="queue">
				{queue()
					.map((item) => item.text)
					.join(' | ') || 'empty'}
			</Readout>
			<Readout name="sent">{sent().join(' | ')}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}
