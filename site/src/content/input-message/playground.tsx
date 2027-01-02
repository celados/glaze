import { ChatMessage } from '@celados/glaze/chat-message'
import { IconChevronDown, IconPlus } from '@celados/glaze/icons'
import { InputMessage } from '@celados/glaze/input-message'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onSettled,
} from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's InputMessage playground (lib/docs/playgrounds/input-message.tsx): a
// short chat over the composer, every option a control.

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		gap: 12,
		width: '100%',
		height: '100%',
	},
	// The transcript scrolls in a ScrollArea.
	scroll: { display: 'flex', flexDirection: 'column', minHeight: 0 },
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	transcript: { display: 'flex', flexDirection: 'column', gap: 8 },
})

const placeholder = 'Why is every other input box so stiff?'
const suggestions = [
	'What is Fluid Functionalism about?',
	'How are the springs behind these animations tuned?',
	'Install the InputMessage component in my project',
]

const photo = () =>
	new File(
		[
			'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#c7d2fe"/><stop offset="1" stop-color="#fbcfe8"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><circle cx="320" cy="240" r="96" fill="#fff" fill-opacity=".6"/></svg>',
		],
		'photo.svg',
		{ type: 'image/svg+xml' },
	)
const receipt = () =>
	new File(['%PDF-1.4\n%%EOF\n'], 'Receipt-2581-4039-8265.pdf', {
		type: 'application/pdf',
	})

type Turn = { from: 'user' | 'assistant'; text: string; files: File[] }
type Status = 'off' | 'idle' | 'streaming'

function Demo(props: { values: PlaygroundValues }) {
	const on = (key: string) => props.values[key] === true
	const [turns, setTurns] = createSignal<Turn[]>([
		{ from: 'user', text: 'Make my input box feel less stiff', files: [] },
	])
	const [files, setFiles] = createSignal<File[]>([])
	const controlStatus = createMemo(() => props.values.status as Status)
	// The controls set the starting point; the demo moves on from there.
	const [status, setStatus] = createSignal<'idle' | 'streaming'>((prev) => {
		const value = controlStatus()
		return value !== 'off' ? value : (prev ?? 'idle')
	})
	createEffect(
		() => on('attachments'),
		(value) => {
			setFiles(value ? [photo(), receipt()] : [])
		},
	)
	let timer: ReturnType<typeof setTimeout> | undefined
	onSettled(() => () => clearTimeout(timer))
	const queueOn = () => props.values.status !== 'off'
	const respond = () => {
		clearTimeout(timer)
		if (queueOn()) setStatus('streaming')
		timer = setTimeout(() => {
			setTurns((all) => [
				...all,
				{ from: 'assistant', text: 'On it.', files: [] },
			])
			setStatus('idle')
		}, 1600)
	}
	return (
		<div {...stylex.props(s.demo)}>
			<ScrollArea styles={s.scroll}>
				<ScrollAreaViewport styles={s.fill}>
					<ScrollAreaContent styles={s.transcript}>
						<For each={turns()}>
							{(turn) => (
								<ChatMessage from={turn.from} files={turn.files}>
									{turn.text}
								</ChatMessage>
							)}
						</For>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<InputMessage
				placeholderSuggestion={on('suggestion') ? placeholder : undefined}
				suggestions={on('suggestions') ? suggestions : undefined}
				history={
					on('history')
						? turns()
								.filter((turn) => turn.from === 'user')
								.map((turn) => turn.text)
						: undefined
				}
				minRows={Number(props.values.minRows)}
				disabled={on('disabled')}
				files={on('attachments') || on('leftSlot') ? files() : undefined}
				onFilesChange={
					on('attachments') || on('leftSlot') ? setFiles : undefined
				}
				status={queueOn() ? status() : undefined}
				onStop={() => {
					clearTimeout(timer)
					setStatus('idle')
				}}
				onSend={(message) => {
					setTurns((all) => [
						...all,
						{ from: 'user', text: message.text, files: message.files },
					])
					setFiles([])
					respond()
				}}
				leftSlot={
					on('leftSlot')
						? (context) => (
								<button
									type="button"
									aria-label="Attach files"
									onClick={() => context.openFilePicker()}
									{...button({
										variant: 'ghost',
										size: 'compact',
										iconOnly: true,
									})}
								>
									<IconPlus {...buttonStyle().icon()} />
								</button>
							)
						: undefined
				}
				rightSlot={
					on('rightSlot') ? (
						<button
							type="button"
							{...button({
								variant: 'ghost',
								size: 'compact',
								trailingIcon: true,
							})}
						>
							Sonnet 4.6
							<IconChevronDown {...buttonStyle().icon()} />
						</button>
					) : undefined
				}
			/>
		</div>
	)
}

/** The composer's props as set, written as Solid code. */
function code(values: PlaygroundValues) {
	const on = (key: string) => values[key] === true
	const status = values.status as Status
	const filesOn = on('attachments') || on('leftSlot')
	const icons = [
		...(on('leftSlot') ? ['IconPlus'] : []),
		...(on('rightSlot') ? ['IconChevronDown'] : []),
	]
	const lines: string[] = []
	lines.push("import { ChatMessage } from '@celados/glaze/chat-message'")
	if (icons.length)
		lines.push(`import { ${icons.join(', ')} } from '@celados/glaze/icons'`)
	lines.push("import { InputMessage } from '@celados/glaze/input-message'")
	if (on('leftSlot') || on('rightSlot'))
		lines.push(
			"import { button, buttonStyle } from '@celados/glaze/stylex/button'",
		)
	lines.push("import { createSignal, For } from 'solid-js'")
	lines.push('')
	lines.push('export default function Chat() {')
	lines.push('\tconst [turns, setTurns] = createSignal([')
	lines.push(
		"\t\t{ text: 'Make my input box feel less stiff', files: [] as File[] },",
	)
	lines.push('\t])')
	if (filesOn)
		lines.push(
			`\tconst [files, setFiles] = createSignal<File[]>(${on('attachments') ? '[photo, receipt]' : '[]'})`,
		)
	if (status !== 'off')
		lines.push(
			`\tconst [status, setStatus] = createSignal<'idle' | 'streaming'>('${status}')`,
		)
	lines.push('\treturn (')
	lines.push('\t\t<>')
	lines.push('\t\t\t<For each={turns()}>')
	lines.push(
		'\t\t\t\t{(turn) => <ChatMessage from="user" files={turn.files}>{turn.text}</ChatMessage>}',
	)
	lines.push('\t\t\t</For>')
	lines.push('\t\t\t<InputMessage')
	if (on('suggestion'))
		lines.push(`\t\t\t\tplaceholderSuggestion="${placeholder}"`)
	if (on('suggestions')) {
		lines.push('\t\t\t\tsuggestions={[')
		for (const item of suggestions) lines.push(`\t\t\t\t\t'${item}',`)
		lines.push('\t\t\t\t]}')
	}
	if (on('history'))
		lines.push('\t\t\t\thistory={turns().map((turn) => turn.text)}')
	if (values.minRows !== '1')
		lines.push(`\t\t\t\tminRows={${String(values.minRows)}}`)
	if (on('disabled')) lines.push('\t\t\t\tdisabled')
	if (filesOn) {
		lines.push('\t\t\t\tfiles={files()}')
		lines.push('\t\t\t\tonFilesChange={setFiles}')
	}
	if (status !== 'off') {
		lines.push('\t\t\t\tstatus={status()}')
		lines.push("\t\t\t\tonStop={() => setStatus('idle')}")
	}
	lines.push('\t\t\t\tonSend={(message) =>')
	lines.push('\t\t\t\t\tsetTurns((all) => [...all, message])')
	lines.push('\t\t\t\t}')
	if (on('leftSlot')) {
		lines.push('\t\t\t\tleftSlot={(context) => (')
		lines.push('\t\t\t\t\t<button')
		lines.push('\t\t\t\t\t\ttype="button"')
		lines.push('\t\t\t\t\t\taria-label="Attach files"')
		lines.push('\t\t\t\t\t\tonClick={() => context.openFilePicker()}')
		lines.push(
			"\t\t\t\t\t\t{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}",
		)
		lines.push('\t\t\t\t\t>')
		lines.push('\t\t\t\t\t\t<IconPlus {...buttonStyle().icon()} />')
		lines.push('\t\t\t\t\t</button>')
		lines.push('\t\t\t\t)}')
	}
	if (on('rightSlot')) {
		lines.push('\t\t\t\trightSlot={')
		lines.push(
			"\t\t\t\t\t<button type=\"button\" {...button({ variant: 'ghost', size: 'compact', trailingIcon: true })}>",
		)
		lines.push('\t\t\t\t\t\tSonnet 4.6')
		lines.push('\t\t\t\t\t\t<IconChevronDown {...buttonStyle().icon()} />')
		lines.push('\t\t\t\t\t</button>')
		lines.push('\t\t\t\t}')
	}
	lines.push('\t\t\t/>')
	lines.push('\t\t</>')
	lines.push('\t)')
	lines.push('}')
	return lines.join('\n')
}

export const playground: Playground = {
	Component: Demo,
	controls: [
		{
			key: 'suggestion',
			label: 'Placeholder suggestion',
			section: 'Composer',
			toggle: true,
		},
		{ key: 'suggestions', label: 'Suggested prompts', toggle: true },
		{ key: 'history', label: 'History recall', toggle: true },
		{ key: 'attachments', label: 'Attachments', toggle: true },
		{
			key: 'minRows',
			label: 'Min rows',
			options: [
				{ value: '1', label: '1' },
				{ value: '2', label: '2' },
				{ value: '3', label: '3' },
			],
		},
		{ key: 'disabled', label: 'Disabled', toggle: true },
		{ key: 'leftSlot', label: 'Left slot', section: 'Slots', toggle: true },
		{ key: 'rightSlot', label: 'Right slot', toggle: true },
		{
			key: 'status',
			label: 'Status',
			section: 'Queue',
			options: [
				{ value: 'off', label: 'Off' },
				{ value: 'idle', label: 'Idle' },
				{ value: 'streaming', label: 'Streaming' },
			],
		},
	],
	initial: {
		suggestion: true,
		suggestions: true,
		history: true,
		attachments: false,
		minRows: '1',
		disabled: false,
		leftSlot: true,
		rightSlot: false,
		status: 'off',
	},
	code,
	stage: { padding: 'compact', height: 560, align: 'bottom' },
}
