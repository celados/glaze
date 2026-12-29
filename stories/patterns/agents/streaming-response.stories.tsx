import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { StreamingResponsePreview } from '../../previews/streaming-response-preview'

const meta = { title: 'Patterns/Agents/Streaming Response' } satisfies Meta

export default meta

/**
 * A stable response surface with completion actions, feedback and an expandable
 * source summary.
 */
export const Default = previewStory(() => <StreamingResponsePreview />)
