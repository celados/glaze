import type { Meta } from 'storybook-solidjs-vite'

import { ChatPreview } from '../../previews/message-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Message Bubble' } satisfies Meta

export default meta

/**
 * A focused conversation surface with six visual treatments, grouped rows and a
 * mount-only bubble pop that never replays while content streams.
 */
export const Default = previewStory(() => <ChatPreview />)
