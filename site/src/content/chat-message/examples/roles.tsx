import { ChatMessage } from '@celados/glaze/chat-message'

export default function ChatMessageRoles() {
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
			<ChatMessage from="user">Right-aligned accent bubble.</ChatMessage>
			<ChatMessage from="assistant">Left-aligned, no background.</ChatMessage>
		</div>
	)
}
