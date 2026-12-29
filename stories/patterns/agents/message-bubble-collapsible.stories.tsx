import type { Meta } from 'storybook-solidjs-vite'

import { MessageBubbleCollapsiblePreview } from '../../previews/message-preview'
import { previewStory } from '../../previews/preview-story'

const meta = {
	title: 'Patterns/Agents/Message Bubble Show More',
} satisfies Meta

export default meta

/**
 * A long assistant message starts as a line-clamped summary and expands through
 * an animated disclosure control.
 */
export const Default = previewStory(() => <MessageBubbleCollapsiblePreview />)
