import type { Meta } from 'storybook-solidjs-vite'

import { MorphingTabsPreview } from '../../previews/compact-blocks-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Morphing Tabs' } satisfies Meta

export default meta

/** Reorderable rooms share a spring-driven liquid surface. */
export const Default = previewStory(() => <MorphingTabsPreview />)
