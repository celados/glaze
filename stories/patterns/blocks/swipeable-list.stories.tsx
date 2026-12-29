import type { Meta } from 'storybook-solidjs-vite'

import { SwipeableListPreview } from '../../previews/interactive-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Swipeable List' } satisfies Meta

export default meta

/** A priority queue with spring-driven swipe action rails. */
export const Default = previewStory(() => <SwipeableListPreview />)
