import type { Meta } from 'storybook-solidjs-vite'

import { MorphingSearchPreview } from '../../previews/data-controls-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Morphing Search' } satisfies Meta

export default meta

/** Expanding search with a moving result highlight. */
export const Default = previewStory(() => <MorphingSearchPreview />)
