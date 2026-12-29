import { ChatMessage } from '@celados/glaze/chat-message'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, For } from 'solid-js'

export default function ChatMessageAppend() {
	const [replies, setReplies] = createSignal<string[]>([])
	return (
		<div
			style={{
				display: 'flex',
				'flex-direction': 'column',
				gap: '8px',
				width: '100%',
			}}
		>
			{/* Already in the transcript at first render: no entrance. */}
			<ChatMessage from="user" entrance={false}>
				Give me a word for “quietly confident”.
			</ChatMessage>
			<For each={replies()}>
				{(reply) => <ChatMessage from="assistant">{reply}</ChatMessage>}
			</For>
			<div>
				<button
					type="button"
					onClick={() =>
						setReplies((list) => [
							...list,
							['Assured.', 'Composed.', 'Self-possessed.'][list.length % 3]!,
						])
					}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Add a reply
				</button>
			</div>
		</div>
	)
}
