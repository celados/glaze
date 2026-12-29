import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { TextShimmerPreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Text Shimmer' } satisfies Meta

export default meta

/** A moving highlight sweeps through text with a configurable duration. */
export const Default = previewStory(() => <TextShimmerPreview />)
