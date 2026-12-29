import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { ToolResultPreview } from '../../previews/tool-result-preview'

const meta = { title: 'Patterns/Agents/Tool Result' } satisfies Meta

export default meta

/** Live terminal output with retry, copy and completion disclosure. */
export const Terminal = previewStory(() => <ToolResultPreview />)

/** A request/response tool result. */
export const Request = previewStory(() => <ToolResultPreview request />)
