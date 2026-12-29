import { ChatMessage } from '@celados/glaze/chat-message'
import { Markdown } from '@celados/glaze/markdown'

const text = `Check your role first: **Viewer** can browse but not export.

- Ask the owner to make you an \`Editor\`
- Or export in batches of 200 frames`

export default function MarkdownChat() {
	return (
		<div
			style={{
				display: 'flex',
				'flex-direction': 'column',
				gap: '8px',
				width: '100%',
			}}
		>
			<ChatMessage from="user" entrance={false}>
				Why is the export button grey?
			</ChatMessage>
			<ChatMessage from="assistant" entrance={false}>
				<Markdown size="compact" text={text} />
			</ChatMessage>
		</div>
	)
}
