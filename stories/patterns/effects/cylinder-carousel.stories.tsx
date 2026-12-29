import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Cylinder Carousel' } satisfies Meta

export default meta

/** Roll a curved carousel by dragging, scrolling or using the arrow keys. */
export const Default = previewStory(() => (
	<GesturePreview id="cylinder-carousel" />
))
