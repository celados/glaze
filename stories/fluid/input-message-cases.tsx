import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show, untrack } from 'solid-js'

import type { TriggerDefinition } from '../../src/components/trigger-menu'
import type { IconComponent } from '../../src/primitives/icon'
import type { InputMessageDocsArgs } from '../../verification/fluid/docs-data/input-message'

import { ChatMessage } from '../../src/components/chat-message'
import { Checkbox } from '../../src/components/checkbox'
import {
	IconBox,
	IconChevronDown,
	IconLayoutGrid,
	IconMonitor,
	IconPlus,
	IconUsers,
} from '../../src/components/icons'
import {
	InputMessage,
	queuedMessageLabel,
	tokenValueLabel,
	type InputMessageSend,
	type QueuedMessage,
} from '../../src/components/input-message'
import {
	type Token,
	type TokenInputValue,
} from '../../src/components/token-input'
import { size } from '../../src/styles/tokens.stylex'
import { button, buttonStyle } from '../../src/stylex/button'
import { chatMessagePortrait } from '../../verification/fluid/docs-data/chat-message'
import {
	inputMessageDocsFrames,
	inputMessagePlaceholderPrompt,
	inputMessagePlaygroundModel,
	inputMessageQueuedPlaceholder,
	inputMessageQueuedSeed,
	inputMessageSeedMessage,
	inputMessageSendHandlerPlaceholder,
	inputMessageSuggestions,
} from '../../verification/fluid/docs-data/input-message'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// InputMessage (docs/fluid-port/input-message.md): each case is one state of
// the composer, FF's docs sections first. The e2e is
// tests/storybook/input-message.spec.ts and
// tests/conformance/input-message.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
	transcript: { display: 'flex', flexDirection: 'column', gap: 8 },
})

const width = inputMessageDocsFrames.basic.width

/** The docs page's portrait as a File, and a PDF the thumbnail shows as a glyph. */
const portraitFile = (name: string) => {
	const [header, data] = chatMessagePortrait.split(',')
	const bytes = Uint8Array.from(atob(data!), (char) => char.charCodeAt(0))
	const type = /^data:([^;]+)/.exec(header!)![1]!
	return new File([bytes], name, { type, lastModified: 1 })
}
const pdfFile = (name: string) =>
	new File(['%PDF-1.4'], name, { type: 'application/pdf', lastModified: 1 })
export const sampleFiles = () => [
	portraitFile('micka.png'),
	pdfFile('Receipt-2581-4039-8265.pdf'),
]

function AttachButton(props: { openFilePicker: () => void }) {
	return (
		<button
			type="button"
			aria-label="Attach files"
			onClick={() => props.openFilePicker()}
			{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
		>
			<IconPlus {...buttonStyle().icon()} />
		</button>
	)
}

function ModelButton() {
	return (
		<button
			type="button"
			{...button({ variant: 'ghost', size: 'compact', trailingIcon: true })}
		>
			{inputMessagePlaygroundModel}
			<IconChevronDown {...buttonStyle().icon()} />
		</button>
	)
}

const names = (files: readonly File[]) =>
	files.map((file) => file.name).join(', ') || 'none'

/** Basic: type, Enter or the button sends; the composer empties itself. */
export function InputMessageBasic() {
	const [sent, setSent] = createSignal('none')
	const [reason, setReason] = createSignal('none')
	const [value, setValue] = createSignal('')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					value={value()}
					onValueChange={(next) => setValue(next)}
					onSend={(message, details) => {
						setSent(message.text)
						setReason(details.reason)
					}}
				/>
				<Readout name="value">{value() || 'empty'}</Readout>
				<Readout name="sent">{sent()}</Readout>
				<Readout name="reason">{reason()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Uncontrolled: `defaultValue`, and `onSend` that cancels keeps the draft. */
export function InputMessageUncontrolled() {
	const [sent, setSent] = createSignal('none')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					defaultValue="Keep this draft"
					placeholder={inputMessageSendHandlerPlaceholder}
					onSend={(message, details) => {
						setSent(message.text)
						if (message.text.startsWith('Keep')) details.cancel()
					}}
				/>
				<Readout name="sent">{sent()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Suggestions: the Tab placeholder and the prompt list under the bar. */
export function InputMessageSuggestions(props: { refresh?: boolean }) {
	const [suggestions, setSuggestions] = createSignal([
		...inputMessageSuggestions,
	])
	return (
		<DemoColumn width={width}>
			<InputMessage
				placeholderSuggestion={inputMessagePlaceholderPrompt}
				suggestions={suggestions()}
			/>
			<Show when={props.refresh}>
				<button
					type="button"
					{...button()}
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => setSuggestions(inputMessageSuggestions.slice(0, 1))}
				>
					Show one suggestion
				</button>
			</Show>
		</DemoColumn>
	)
}

/** History: ArrowUp brings back sent messages, ArrowDown the draft. */
export function InputMessageHistory() {
	const [history, setHistory] = createSignal<string[]>([
		inputMessageSeedMessage,
		'Second message',
	])
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					history={history()}
					onSend={(message) => setHistory((list) => [...list, message.text])}
				/>
				<Readout name="history">{history().join(' | ')}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Attachments: picker, drop and paste; tiles remove their file. */
export function InputMessageAttachments() {
	const [files, setFiles] = createSignal<File[]>(sampleFiles())
	const [reason, setReason] = createSignal('none')
	const [sent, setSent] = createSignal('none')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					files={files()}
					onFilesChange={(next, details) => {
						setFiles(next)
						setReason(details.reason)
					}}
					onSend={(message) =>
						setSent(`${message.text || '(no text)'} + ${names(message.files)}`)
					}
					leftSlot={(context) => (
						<AttachButton openFilePicker={context.openFilePicker} />
					)}
				/>
				<Readout name="files">{names(files())}</Readout>
				<Readout name="reason">{reason()}</Readout>
				<Readout name="sent">{sent()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Streaming: an empty draft makes the button Stop; a draft is sent as usual. */
export function InputMessageStreaming() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					status={status()}
					onStop={() => setStatus('idle')}
					onSend={() => setStatus('streaming')}
				/>
				<Readout name="status">{status()}</Readout>
			</div>
		</DemoColumn>
	)
}

const seedQueue = (): QueuedMessage[] =>
	inputMessageQueuedSeed.queue.map((item, index) => ({
		id: `q${index + 1}`,
		text: item.text,
		files: item.attachments ? [portraitFile('mockup.png')] : [],
	}))

/** Queue: while streaming a submit queues; rows edit, delete, move, reorder. */
export function InputMessageQueue() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [queue, setQueue] = createSignal<QueuedMessage[]>(seedQueue())
	const [reason, setReason] = createSignal('none')
	const [sent, setSent] = createSignal<string[]>([inputMessageQueuedSeed.turn])
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<div {...stylex.attrs(s.transcript)}>
					<For each={sent()}>
						{(text) => (
							<ChatMessage from="user" entrance={false}>
								{text}
							</ChatMessage>
						)}
					</For>
				</div>
				<InputMessage
					placeholder={inputMessageQueuedPlaceholder}
					status={status()}
					queue={queue()}
					onQueueChange={(next, details) => {
						setQueue(next)
						setReason(details.reason)
					}}
					onStop={() => setStatus('idle')}
					onSend={(message) => {
						setSent((list) => [...list, message.text])
						setStatus('streaming')
					}}
				/>
				<div {...stylex.attrs(s.row)}>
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
				<Readout name="reason">{reason()}</Readout>
				<Readout name="status">{status()}</Readout>
			</div>
		</DemoColumn>
	)
}

/**
 * Steer: while streaming, Cmd/Ctrl+Enter sends the draft into the running reply
 * and each queued row has Send now. `cancel` makes the next send keep what it
 * would send (the canceled path).
 */
export function InputMessageSteer() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [queue, setQueue] = createSignal<QueuedMessage[]>(seedQueue().slice(1))
	const [cancel, setCancel] = createSignal(false)
	const [sent, setSent] = createSignal<string[]>([])
	const [reason, setReason] = createSignal('none')
	const [queued, setQueued] = createSignal('none')
	const [queueReason, setQueueReason] = createSignal('none')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					placeholder={inputMessageQueuedPlaceholder}
					steer
					status={status()}
					queue={queue()}
					onQueueChange={(next, details) => {
						setQueue(next)
						setQueueReason(details.reason)
					}}
					onStop={() => setStatus('idle')}
					onSend={(message, details) => {
						setReason(details.reason)
						setQueued(details.queuedId ?? 'none')
						if (cancel()) {
							details.cancel()
							return
						}
						setSent((list) => [...list, message.text])
					}}
				/>
				<Checkbox
					label="Cancel sends"
					checked={cancel()}
					onCheckedChange={(checked) => setCancel(checked === true)}
				/>
				<Readout name="sent">{sent().join(' | ') || 'none'}</Readout>
				<Readout name="reason">{reason()}</Readout>
				<Readout name="queued-id">{queued()}</Readout>
				<Readout name="queue">
					{queue()
						.map((item) => item.text)
						.join(' | ') || 'empty'}
				</Readout>
				<Readout name="queue-reason">{queueReason()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Left slot only: the attach button. */
export function InputMessageLeftSlot() {
	const [files, setFiles] = createSignal<File[]>([])
	return (
		<DemoColumn width={width}>
			<InputMessage
				files={files()}
				onFilesChange={(next) => setFiles(next)}
				leftSlot={(context) => (
					<AttachButton openFilePicker={context.openFilePicker} />
				)}
			/>
		</DemoColumn>
	)
}

/** Right slot only: a model button before Send. */
export function InputMessageRightSlot() {
	return (
		<DemoColumn width={width}>
			<InputMessage rightSlot={<ModelButton />} />
		</DemoColumn>
	)
}

/** Disabled: the field, Send and drops are off. */
export function InputMessageDisabled() {
	return (
		<DemoColumn width={width}>
			<InputMessage disabled defaultValue="Replies are closed" />
		</DemoColumn>
	)
}

/** Compact: the density step pinned. */
export function InputMessageCompact() {
	return (
		<DemoColumn width={width}>
			<InputMessage
				size="compact"
				placeholderSuggestion={inputMessagePlaceholderPrompt}
				rightSlot={<ModelButton />}
			/>
		</DemoColumn>
	)
}

/** Rows: three rows tall at first, five at most. */
export function InputMessageRows() {
	return (
		<DemoColumn width={width}>
			<InputMessage minRows={3} maxRows={5} />
		</DemoColumn>
	)
}

/** The Playground: FF's controls as story args. */
export function InputMessagePlayground(props: InputMessageDocsArgs) {
	const [files, setFiles] = createSignal<File[]>([])
	const [queue, setQueue] = createSignal<QueuedMessage[]>([])
	const [sent, setSent] = createSignal<string[]>([inputMessageSeedMessage])
	const [status, setStatus] = createSignal<'idle' | 'streaming'>(
		untrack(() => props.status) === 'streaming' ? 'streaming' : 'idle',
	)
	const queueOn = () => props.status !== 'off'
	const filesOn = () => props.leftSlot || props.attachments
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<div {...stylex.attrs(s.transcript)}>
					<For each={sent()}>
						{(text) => (
							<ChatMessage from="user" entrance={false}>
								{text}
							</ChatMessage>
						)}
					</For>
				</div>
				<InputMessage
					placeholderSuggestion={
						props.suggestion ? inputMessagePlaceholderPrompt : undefined
					}
					suggestions={
						props.suggestionsOn ? [...inputMessageSuggestions] : undefined
					}
					history={props.historyOn ? sent() : undefined}
					minRows={props.minRows}
					disabled={props.disabled}
					files={filesOn() ? files() : undefined}
					onFilesChange={filesOn() ? (next) => setFiles(next) : undefined}
					leftSlot={
						props.leftSlot
							? (context) => (
									<AttachButton openFilePicker={context.openFilePicker} />
								)
							: undefined
					}
					rightSlot={props.rightSlot ? <ModelButton /> : undefined}
					status={queueOn() ? status() : undefined}
					queue={queueOn() ? queue() : undefined}
					onQueueChange={queueOn() ? (next) => setQueue(next) : undefined}
					onStop={queueOn() ? () => setStatus('idle') : undefined}
					onSend={(message) => {
						setSent((list) => [...list, message.text])
						if (queueOn()) setStatus('streaming')
					}}
				/>
			</div>
		</DemoColumn>
	)
}

// --- mentions: `triggers` makes the field a token editor ----------------------

const mentionGlyphs: Record<string, IconComponent> = {
	node: IconBox,
	group: IconUsers,
	device: IconMonitor,
	app: IconLayoutGrid,
	Nodes: IconBox,
	Groups: IconUsers,
	Devices: IconMonitor,
	Apps: IconLayoutGrid,
}

const mentionItem = (kind: string, id: string) => ({
	value: `${kind}:${id}`,
	label: id,
})

const mentionGroups = [
	{
		type: 'group' as const,
		label: 'Nodes',
		items: ['tokyo-1', 'tokyo-2', 'frankfurt-1'].map((id) =>
			mentionItem('node', id),
		),
	},
	{
		type: 'group' as const,
		label: 'Groups',
		items: ['edge', 'batch'].map((id) => mentionItem('group', id)),
	},
	{
		type: 'group' as const,
		label: 'Devices',
		items: ['kitchen-display', 'tokyo-gateway'].map((id) =>
			mentionItem('device', id),
		),
	},
	{
		type: 'group' as const,
		label: 'Apps',
		items: ['wall', 'whiteboard'].map((id) => mentionItem('app', id)),
	},
]

/** A loader with latency: the candidates arrive 400ms after typing pauses. */
const searchRegions = (query: string, { signal }: { signal: AbortSignal }) =>
	new Promise<{ value: string; label: string }[]>((resolve, reject) => {
		const timer = setTimeout(
			() =>
				resolve(
					['eu-west', 'eu-central', 'us-east', 'ap-northeast']
						.filter((region) => region.includes(query.toLowerCase()))
						.map((region) => ({ value: region, label: region })),
				),
			400,
		)
		signal.addEventListener('abort', () => {
			clearTimeout(timer)
			reject(signal.reason)
		})
	})

/** `@` mixes kinds (the token's type comes from the item); `#` loads regions. */
const mentionTriggers: TriggerDefinition[] = [
	{
		char: '@',
		items: mentionGroups,
		insert: (item) => {
			const [kind = 'node', id = String(item.value)] = String(item.value).split(
				':',
			)
			return { type: kind, value: id, label: item.label }
		},
	},
	{ char: '#', type: 'region', items: searchRegions },
]

const mentionIcon = (token: Token) =>
	mentionGlyphs[token.type] ?? mentionGlyphs[String(token.data?.group ?? '')]

const seedTokens: TokenInputValue = [
	'Restart ',
	{ type: 'node', value: 'tokyo-1', label: 'tokyo-1', data: { trigger: '@' } },
	' and check ',
	{ type: 'app', value: 'wall', label: 'wall', data: { trigger: '@' } },
]

/** The structured payload as a readout: text and each token's type:value. */
const describeTokens = (message: InputMessageSend) =>
	(message.tokens ?? [])
		.map((segment) =>
			typeof segment === 'string'
				? segment
				: `{${segment.type}:${segment.value}}`,
		)
		.join('')

/**
 * Mentions: `@` opens nodes, groups, devices and apps at the caret, `#` loads
 * regions; a choice inserts a token. Readouts: the plain `text`, the structured
 * `tokens`, the reason, and the controlled `tokenValue` as text.
 */
export function InputMessageMentions() {
	const [sent, setSent] = createSignal('none')
	const [tokens, setTokens] = createSignal('none')
	const [reason, setReason] = createSignal('none')
	const [value, setValue] = createSignal<TokenInputValue>([])
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					triggers={mentionTriggers}
					tokenIcon={mentionIcon}
					placeholder="Ask, or type @ to mention"
					tokenValue={value()}
					onTokenValueChange={(next) => setValue(next)}
					onSend={(message, details) => {
						setSent(message.text)
						setTokens(describeTokens(message))
						setReason(details.reason)
					}}
				/>
				<Readout name="value">{tokenValueLabel(value()) || 'empty'}</Readout>
				<Readout name="sent">{sent()}</Readout>
				<Readout name="tokens">{tokens()}</Readout>
				<Readout name="reason">{reason()}</Readout>
			</div>
		</DemoColumn>
	)
}

/**
 * Mentions while streaming: a submit queues the draft with its tokens; a queued
 * message keeps them through dispatch (when the response ends), steer and edit.
 */
export function InputMessageMentionsQueue() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [queue, setQueue] = createSignal<QueuedMessage[]>([
		{
			id: 'q1',
			text: 'Restart @tokyo-1 and check @wall',
			files: [],
			tokens: seedTokens,
		},
	])
	const [sent, setSent] = createSignal<string[]>([])
	const [reason, setReason] = createSignal('none')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					triggers={mentionTriggers}
					tokenIcon={mentionIcon}
					steer
					status={status()}
					queue={queue()}
					onQueueChange={(next) => setQueue(next)}
					onStop={() => setStatus('idle')}
					onSend={(message, details) => {
						setReason(details.reason)
						setSent((list) => [...list, describeTokens(message)])
						setStatus('streaming')
					}}
				/>
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						onClick={() => setStatus('idle')}
						{...button({ variant: 'secondary', size: 'compact' })}
					>
						End response
					</button>
				</div>
				<Readout name="sent">{sent().join(' | ') || 'none'}</Readout>
				<Readout name="reason">{reason()}</Readout>
				<Readout name="queue">
					{queue()
						.map((item) => queuedMessageLabel(item))
						.join(' | ') || 'empty'}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** Mentions with history: ArrowUp recalls a sent message as plain text. */
export function InputMessageMentionsHistory() {
	return (
		<DemoColumn width={width}>
			<InputMessage
				triggers={mentionTriggers}
				tokenIcon={mentionIcon}
				history={['Restart @tokyo-1 and check @wall']}
			/>
		</DemoColumn>
	)
}

/**
 * Every label through its label prop or formatter (French): the field, the
 * drop placeholder, the lists, a queued row (a file-only one reads its count),
 * its Send now and remove buttons, the live announcement and the suggestion.
 */
export function InputMessageLocalized() {
	const [status, setStatus] = createSignal<'idle' | 'streaming'>('streaming')
	const [queue, setQueue] = createSignal<QueuedMessage[]>([
		{
			id: 'q1',
			text: '',
			files: [portraitFile('a.png'), portraitFile('b.png')],
		},
		{ id: 'q2', text: 'Resserrer les marges', files: [] },
	])
	const [files, setFiles] = createSignal<File[]>([portraitFile('c.png')])
	const [announced, setAnnounced] = createSignal('none')
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					steer
					status={status()}
					queue={queue()}
					onQueueChange={(next) => setQueue(next)}
					files={files()}
					onFilesChange={setFiles}
					onSend={() => setAnnounced('sent')}
					fieldLabel="Votre message"
					dropLabel="Déposez les fichiers ici"
					attachmentsLabel="Pièces jointes"
					queueListLabel="Messages en attente"
					attachmentCountLabel={(n) =>
						`${n} pièce${n === 1 ? '' : 's'} jointe${n === 1 ? '' : 's'}`
					}
					queuedItemLabel={(i, n, label) =>
						`Message en attente ${i} sur ${n} : ${label}`
					}
					removeQueuedLabel={(label) => `Retirer le message : ${label}`}
					steerLabel="Envoyer maintenant"
					sentAnnouncement={(left) =>
						`Message envoyé.${left ? ` ${left} en attente.` : ''}`
					}
					suggestionsLabel="Suggestions"
					suggestions={['Résume la page']}
				/>
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						onClick={() => setStatus('idle')}
						{...button({ variant: 'secondary', size: 'compact' })}
					>
						End response
					</button>
				</div>
				<Readout name="sent">{announced()}</Readout>
			</div>
		</DemoColumn>
	)
}

type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error'

/**
 * Glaze: the AI SDK's four `useChat` statuses. `submitted` is busy like
 * `streaming`; `error` holds the queue until it clears to `ready`, which
 * releases the head.
 */
export function InputMessageStatuses() {
	const [status, setStatus] = createSignal<ChatStatus>('submitted')
	const [queue, setQueue] = createSignal<QueuedMessage[]>([])
	const [sent, setSent] = createSignal<string[]>([])
	const [ids, setIds] = createSignal<string[]>([])
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					status={status()}
					queue={queue()}
					onQueueChange={(next) => setQueue(next)}
					onStop={() => setStatus('ready')}
					onSend={(message, details) => {
						setSent((list) => [...list, message.text])
						if (details.queuedId) setIds((list) => [...list, details.queuedId!])
					}}
				/>
				<div {...stylex.attrs(s.row)}>
					<For each={['ready', 'submitted', 'streaming', 'error'] as const}>
						{(next) => (
							<button
								type="button"
								aria-pressed={status() === next ? 'true' : 'false'}
								onClick={() => setStatus(next)}
								{...button({
									variant: status() === next ? 'primary' : 'secondary',
									size: 'compact',
								})}
							>
								{next}
							</button>
						)}
					</For>
				</div>
				<Readout name="status">{status()}</Readout>
				<Readout name="queue">
					{queue()
						.map((item) => item.text)
						.join(' | ') || 'empty'}
				</Readout>
				<Readout name="sent">{sent().join(' | ') || 'none'}</Readout>
				<Readout name="queued-ids">{ids().join(' ') || 'none'}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Glaze: an empty `accept` takes any file. */
export function InputMessageAnyFile() {
	const [files, setFiles] = createSignal<File[]>([])
	return (
		<DemoColumn width={width}>
			<div {...stylex.attrs(s.column)}>
				<InputMessage
					accept=""
					files={files()}
					onFilesChange={(next) => setFiles(next)}
				/>
				<Readout name="files">{names(files())}</Readout>
			</div>
		</DemoColumn>
	)
}
