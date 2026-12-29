import type { Meta } from 'storybook-solidjs-vite'

import { InfiniteMasonryPreview } from '../../previews/final-blocks-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Infinite Masonry' } satisfies Meta

export default meta

/** Infinite Masonry source preview. */
export const Default = previewStory(() => <InfiniteMasonryPreview />)
