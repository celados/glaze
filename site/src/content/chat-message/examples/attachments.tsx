import { ChatMessage } from '@celados/glaze/chat-message'

// A file that lives at a URL: the AI SDK's file part passes straight in.
const sketch = {
	url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Crect width='160' height='160' fill='%23e0e7ff'/%3E%3Ccircle cx='80' cy='64' r='28' fill='%236366f1'/%3E%3Crect x='36' y='104' width='88' height='40' rx='20' fill='%236366f1'/%3E%3C/svg%3E",
	mediaType: 'image/svg+xml',
	filename: 'avatar.svg',
}

export default function ChatMessageAttachments() {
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
			<ChatMessage from="user" files={[sketch]}>
				Can you use this as my new avatar?
			</ChatMessage>
			<ChatMessage from="assistant">
				Looks great — it'll crop cleanly into the circle.
			</ChatMessage>
		</div>
	)
}
