import type { Meta } from 'storybook-solidjs-vite'

import { ChatPreview } from '../../previews/message-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Message' } satisfies Meta

export default meta

/**
 * Composable message rows with avatars, metadata, footers and typing indicators
 * around a shared sender-side context.
 */
export const Default = previewStory(() => (
	<ChatPreview showAvatars showMetadata assistantVariant="ghost" />
))
