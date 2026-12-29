import type { Meta } from 'storybook-solidjs-vite'

import { MessageBubbleAvatarsPreview } from '../../previews/message-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Message Bubble Avatars' } satisfies Meta

export default meta

/**
 * Progressively arriving messages with sender avatars, metadata, delivery state
 * and grouped follow-up alignment.
 */
export const Default = previewStory(() => <MessageBubbleAvatarsPreview />)
