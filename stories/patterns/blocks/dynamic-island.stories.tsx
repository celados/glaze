import type { Meta } from 'storybook-solidjs-vite'

import { DynamicIslandPreview } from '../../previews/final-blocks-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Dynamic Island' } satisfies Meta

export default meta

/** Dynamic Island source preview. */
export const Default = previewStory(() => <DynamicIslandPreview />)
