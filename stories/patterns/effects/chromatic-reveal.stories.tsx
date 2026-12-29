import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { ChromaticTextRevealPreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Dia Text Animation' } satisfies Meta

export default meta

/**
 * A clipped chromatic edge sweeps through each final word while sentence width
 * stays stable.
 */
export const Default = previewStory(() => <ChromaticTextRevealPreview />)
