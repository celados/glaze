import type { Meta } from 'storybook-solidjs-vite'

import { BloomMenuPreview } from '../../previews/final-blocks-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Bloom Menu' } satisfies Meta

export default meta

/** Bloom Menu source preview. */
export const Default = previewStory(() => <BloomMenuPreview />)
