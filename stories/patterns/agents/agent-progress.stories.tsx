import type { Meta } from 'storybook-solidjs-vite'

import { AgentProgressPreview } from '../../previews/agents-chat-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Agent Progress' } satisfies Meta

export default meta

/**
 * A compact activity glyph, action verb and live tabular timer for long-running
 * work.
 */
export const Default = previewStory(() => <AgentProgressPreview />)
