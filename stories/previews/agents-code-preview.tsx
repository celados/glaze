import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { ConfirmationState } from '../../patterns/agents/confirmation'

import { CodeBlock } from '../../patterns/agents/code-block'
import { Confirmation } from '../../patterns/agents/confirmation'
import { MessageScroller } from '../../patterns/agents/message-scroller'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from '../fluid/input-story'
import { previewFlag } from './preview-story'

// CodeBlock, Confirmation and MessageScroller (patterns/agents) on a page.

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		width: 520,
		maxWidth: '100%',
		color: colors.foreground,
	},
	scroller: { height: 320 },
	transcript: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 12,
	},
	message: {
		maxWidth: '85%',
		padding: 8,
		borderRadius: 8,
		fontSize: size.text,
		lineHeight: 1.5,
	},
	user: { alignSelf: 'flex-end', backgroundColor: colors.tint },
	assistant: { alignSelf: 'flex-start' },
	row: { display: 'flex', gap: size.gap },
})

const sample = `import { CodeBlock } from './code-block'

export function Example() {
  return <CodeBlock code={source} language="tsx" />
}
`

export function CodeBlockPreview() {
	const [copies, setCopies] = createSignal(0)
	const highlighted =
		'<pre><code><span style="color:light-dark(#d73a49,#ff7b72)">const</span> answer = <span style="color:light-dark(#005cc5,#79c0ff)">42</span>\n<span style="color:light-dark(#d73a49,#ff7b72)">export</span> { answer }</code></pre>'
	return (
		<div {...stylex.attrs(s.column)}>
			{previewFlag('highlighted') ? (
				<CodeBlock
					code={'const answer = 42\nexport { answer }'}
					html={highlighted}
					language="ts"
				/>
			) : previewFlag('bare') ? (
				<CodeBlock code={sample} hideHeader />
			) : previewFlag('long') ? (
				<CodeBlock
					code={Array.from({ length: 40 }, (_, i) => `line ${i + 1}`).join(
						'\n',
					)}
					filename="output.log"
					lineNumbers
					maxHeight={160}
				/>
			) : (
				<CodeBlock
					code={sample}
					filename="example.tsx"
					lineNumbers={previewFlag('numbers')}
					onCopy={() => setCopies(copies() + 1)}
				/>
			)}
			<Readout name="copies">{copies()}</Readout>
		</div>
	)
}

export function ConfirmationPreview() {
	const [state, setState] = createSignal<ConfirmationState>(
		previewFlag('approved')
			? 'approved'
			: previewFlag('denied')
				? 'denied'
				: 'requested',
	)
	return (
		<div {...stylex.attrs(s.column)}>
			<Confirmation
				title="Run bun run build?"
				description="Builds the library and writes dist/ in the working directory."
				state={state()}
				onApprove={() => setState('approved')}
				onDeny={() => setState('denied')}
			/>
			<button
				type="button"
				onClick={() => setState('requested')}
				{...button({ variant: 'secondary', size: 'compact' })}
			>
				Reset
			</button>
			<Readout name="state">{state()}</Readout>
		</div>
	)
}

type Turn = { id: number; from: 'user' | 'assistant'; text: string }

const reply = (n: number) =>
	`Reply ${n}. `.repeat(1) +
	'A streamed answer that keeps growing as chunks arrive, long enough to wrap across a few lines in the transcript. '.repeat(
		3,
	)

export function MessageScrollerPreview() {
	// Seeded turns take ids 0–5; new turns continue after them.
	let id = 5
	const [turns, setTurns] = createSignal<Turn[]>(
		Array.from({ length: 6 }, (_, i) => ({
			id: i,
			from: i % 2 === 0 ? 'user' : 'assistant',
			text: reply(i + 1),
		})),
	)
	const [atEnd, setAtEnd] = createSignal(true)
	const send = () =>
		setTurns((list) => [
			...list,
			{ id: ++id, from: 'user', text: `Question ${id}` },
			{ id: ++id, from: 'assistant', text: 'Streaming' },
		])
	const stream = () =>
		setTurns((list) =>
			list.map((turn, index) =>
				index === list.length - 1
					? { ...turn, text: `${turn.text} More streamed words.` }
					: turn,
			),
		)
	return (
		<div {...stylex.attrs(s.column)}>
			<MessageScroller
				{...stylex.attrs(s.scroller)}
				jumpToLatest
				anchorTurns={previewFlag('anchor')}
				onAtEndChange={setAtEnd}
				contentClassName={stylex.attrs(s.transcript).class}
			>
				<For each={turns()} keyed={(turn) => turn.id}>
					{(turn) => (
						<div
							data-slot="message"
							data-from={turn().from}
							{...stylex.attrs(
								s.message,
								turn().from === 'user' ? s.user : s.assistant,
							)}
						>
							{turn().text}
						</div>
					)}
				</For>
			</MessageScroller>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					onClick={send}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Send
				</button>
				<button
					type="button"
					onClick={stream}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Stream
				</button>
			</div>
			<Readout name="at-end">{atEnd() ? 'true' : 'false'}</Readout>
		</div>
	)
}
