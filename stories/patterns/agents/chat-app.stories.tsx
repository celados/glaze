import type { Meta } from 'storybook-solidjs-vite'

import { ChatAppPreview } from '../../previews/chat-app-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Chat App' } satisfies Meta

export default meta

/**
 * The complete source conversation, tools, approvals, model and prompt
 * composition.
 */
export const Default = previewStory(() => <ChatAppPreview />)
