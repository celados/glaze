import type { Meta } from 'storybook-solidjs-vite'

import { ReasoningTextPreview } from '../../previews/agents-chat-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Reasoning Text' } satisfies Meta

export default meta

/**
 * Cycling reasoning phrases with cascade, swap or scramble transitions and an
 * ASCII indicator.
 */
export const Default = previewStory(() => <ReasoningTextPreview />)
