import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../previews/preview-story'
import {
	ChatMessageAttachmentsExample,
	ChatMessageConversationExample,
	ChatMessageHistoryExample,
	ChatMessageRemoteFilesExample,
	ChatMessageRolesExample,
} from './chat-message-docs'
import { reviewStory } from './review-stage'

// FF's ChatMessage docs page, section by section (reference cases
// `docs-chat-message-<section>`). The page has no playground.
const meta = { title: 'Fluid/Chat Message' } satisfies Meta

export default meta

export const Conversation = reviewStory(
	() => <ChatMessageConversationExample />,
	{ case: 'docs-chat-message-conversation' },
)
export const Roles = reviewStory(() => <ChatMessageRolesExample />, {
	case: 'docs-chat-message-roles',
})
export const Attachments = reviewStory(
	() => <ChatMessageAttachmentsExample />,
	{ case: 'docs-chat-message-attachments' },
)

// Glaze extension (no FF reference case): `entrance={false}`, FF's
// `AnimatePresence initial={false}` for messages already present.
export const History = previewStory(() => <ChatMessageHistoryExample />)

// Glaze extension: files that live at a URL, a failed image falling back to the
// document glyph.
export const RemoteFiles = previewStory(() => <ChatMessageRemoteFilesExample />)
