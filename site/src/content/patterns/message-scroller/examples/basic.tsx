import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { MessageScroller } from '~/patterns/agents/message-scroller'

const s = stylex.create({
	column: {
		display: 'flex',
		width: '100%',
		maxWidth: 520,
		flexDirection: 'column',
		gap: size.gap,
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
		fontSize: 14,
		lineHeight: 1.5,
	},
	user: { alignSelf: 'flex-end', backgroundColor: colors.tint },
	assistant: { alignSelf: 'flex-start' },
	row: { display: 'flex', gap: size.gap },
})

type Turn = { id: number; from: 'user' | 'assistant'; text: string }

const answer =
	'A streamed answer that keeps growing as chunks arrive, long enough to wrap across a few lines in the transcript. '

export default function MessageScrollerBasic() {
	let id = 5
	const [turns, setTurns] = createSignal<Turn[]>(
		Array.from({ length: 6 }, (_, i) => ({
			id: i,
			from: i % 2 === 0 ? 'user' : 'assistant',
			text: i % 2 === 0 ? `Question ${i / 2 + 1}` : answer.repeat(3),
		})),
	)
	const send = () =>
		setTurns((list) => [
			...list,
			{ id: ++id, from: 'user', text: `Question ${Math.ceil(id / 2)}` },
			{ id: ++id, from: 'assistant', text: 'Streaming' },
		])
	// Grows the last turn, as a streamed chunk would.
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
				contentClassName={stylex.attrs(s.transcript).class}
			>
				<For each={turns()} keyed={(turn) => turn.id}>
					{(turn) => (
						<div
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
		</div>
	)
}
