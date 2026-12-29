import type { Meta } from 'storybook-solidjs-vite'

import { AISidebarPreview } from '../../previews/ai-sidebar-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/AI Sidebar' } satisfies Meta

export default meta

/** A resource tree with inline renaming and nested drag and keyboard moves. */
export const Default = previewStory(() => <AISidebarPreview />)
