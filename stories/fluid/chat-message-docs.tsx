import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import type { RemoteFile } from '../../src/components/file-thumbnail'

import { ChatMessage } from '../../src/components/chat-message'
import { IconCopy, IconPencil, IconRotateCcw } from '../../src/components/icons'
import { chatMessageStyle } from '../../src/stylex/chat-message'
import {
	chatMessageAttachmentReply,
	chatMessageConversation,
	chatMessageDocsFrame,
	chatMessagePortrait,
} from '../../verification/fluid/docs-data/chat-message'

// FF's ChatMessage docs page (app/docs/chat-message/page.tsx): Conversation,
// Roles and Attachments. The reference cases are
// the removed FF reference app's docs/chat-message.tsx.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
})

function frame() {
	return `width: ${chatMessageDocsFrame.width}px`
}

/**
 * Illustrative only, like FF's: copy plus edit (user) or regenerate
 * (assistant).
 */
function MessageActions(props: { from: 'user' | 'assistant' }) {
	const action = () => chatMessageStyle({ from: props.from }).action()
	return (
		<>
			<button type="button" aria-label="Copy message" {...action()}>
				<IconCopy size={13} strokeWidth={1.5} />
			</button>
			<button
				type="button"
				aria-label={
					props.from === 'user' ? 'Edit message' : 'Regenerate response'
				}
				{...action()}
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

/** "Conversation". */
export function ChatMessageConversationExample() {
	return (
		<div style={frame()} data-docs-frame>
			<div {...stylex.attrs(s.column)}>
				<For each={chatMessageConversation}>
					{(message) => (
						<ChatMessage
							from={message.from}
							time={message.time}
							actions={<MessageActions from={message.from} />}
						>
							{message.text}
						</ChatMessage>
					)}
				</For>
			</div>
		</div>
	)
}

/** "Roles". */
export function ChatMessageRolesExample() {
	return (
		<div style={frame()} data-docs-frame>
			<div {...stylex.attrs(s.column)}>
				<ChatMessage from="user">Right-aligned accent bubble.</ChatMessage>
				<ChatMessage from="assistant">Left-aligned, no background.</ChatMessage>
			</div>
		</div>
	)
}

/** Glaze: a transcript loaded with its history, which plays no entrance. */
export function ChatMessageHistoryExample() {
	return (
		<div style={frame()} data-docs-frame>
			<div {...stylex.attrs(s.column)}>
				<ChatMessage from="user" entrance={false}>
					Already in the transcript.
				</ChatMessage>
				<ChatMessage from="assistant" entrance={false}>
					Present on first render, so it does not rise in.
				</ChatMessage>
			</div>
		</div>
	)
}

// The docs page wraps the public profile image as a File; here its 160px copy
// travels as a data URI, so the story needs no network.
const portrait = (() => {
	const [header, data] = chatMessagePortrait.split(',')
	const bytes = Uint8Array.from(atob(data!), (char) => char.charCodeAt(0))
	const type = /^data:([^;]+)/.exec(header!)![1]!
	return new File([bytes], 'micka.jpg', { type, lastModified: 1 })
})()

/** "Attachments". */
export function ChatMessageAttachmentsExample() {
	return (
		<div style={frame()} data-docs-frame>
			<div {...stylex.attrs(s.column)}>
				<ChatMessage from="user" files={[portrait]}>
					Can you use this as my new avatar?
				</ChatMessage>
				<ChatMessage from="assistant">{chatMessageAttachmentReply}</ChatMessage>
			</div>
		</div>
	)
}

// Remote files carry a URL instead of bytes: the portrait's data URI stands in
// for a saved conversation's, and a second image points nowhere, so its
// thumbnail falls back to the document glyph.
const remoteFiles: RemoteFile[] = [
	{ url: chatMessagePortrait, mediaType: 'image/jpeg', filename: 'micka.jpg' },
	{
		url: 'data:image/png;base64,broken',
		mediaType: 'image/png',
		filename: 'expired.png',
	},
	{
		url: 'https://example.invalid/report.pdf',
		mediaType: 'application/pdf',
		filename: 'report.pdf',
	},
]

/** Glaze: attachments that live at a URL (the AI SDK's file part). */
export function ChatMessageRemoteFilesExample() {
	return (
		<div style={frame()} data-docs-frame>
			<div {...stylex.attrs(s.column)}>
				<ChatMessage from="user" files={remoteFiles}>
					Loaded back from a saved conversation.
				</ChatMessage>
			</div>
		</div>
	)
}
