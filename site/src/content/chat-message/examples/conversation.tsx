import { ChatMessage } from '@celados/glaze/chat-message'
import { IconCopy, IconPencil, IconRotateCcw } from '@celados/glaze/icons'
import { chatMessageStyle } from '@celados/glaze/stylex/chat-message'
import { For } from 'solid-js'

const messages = [
	{
		from: 'user',
		time: 'Wednesday 6:06 PM',
		text: 'What does “good design” actually mean? Everyone says it, no one defines it.',
	},
	{
		from: 'assistant',
		text: "Good design is mostly invisible — you only notice it when it's missing. It's less about how something looks and more about how effortlessly it lets you do what you came to do.",
	},
	{ from: 'user', time: 'Wednesday 6:07 PM', text: 'So function over form?' },
	{
		from: 'assistant',
		text: 'Not quite. Form is part of function — something that feels good to use is, in a real sense, working better. The split between the two is mostly a myth.',
	},
	{
		from: 'user',
		time: 'Wednesday 6:08 PM',
		text: 'That reframes it completely.',
	},
] as const

function Actions(props: { from: 'user' | 'assistant' }) {
	const look = () => chatMessageStyle({ from: props.from }).action()
	return (
		<>
			<button type="button" aria-label="Copy message" {...look()}>
				<IconCopy size={13} strokeWidth={1.5} />
			</button>
			<button
				type="button"
				aria-label={
					props.from === 'user' ? 'Edit message' : 'Regenerate response'
				}
				{...look()}
			>
				{props.from === 'user' ? (
					<IconPencil size={13} strokeWidth={1.5} />
				) : (
					<IconRotateCcw size={13} strokeWidth={1.5} />
				)}
			</button>
		</>
	)
}

export default function ChatMessageConversation() {
	return (
		<div
			style={{
				display: 'flex',
				'flex-direction': 'column',
				gap: '8px',
				width: '100%',
				'max-width': '576px',
			}}
		>
			<For each={messages}>
				{(message) => (
					<ChatMessage
						from={message.from}
						time={'time' in message ? message.time : undefined}
						actions={<Actions from={message.from} />}
						entrance={false}
					>
						{message.text}
					</ChatMessage>
				)}
			</For>
		</div>
	)
}
