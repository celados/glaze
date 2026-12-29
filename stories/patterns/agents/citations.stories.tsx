import type { Meta } from 'storybook-solidjs-vite'

import { CitationsPreview } from '../../previews/agents-media-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Citations' } satisfies Meta

export default meta

/** Streamed source references, site favicons and inline anchors. */
export const Default = previewStory(() => <CitationsPreview />)
