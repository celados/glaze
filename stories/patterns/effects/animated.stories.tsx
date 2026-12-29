import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { AnimatedNumberPreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Animated Number' } satisfies Meta

export default meta

/** A formatted value counts up from zero when it enters the viewport. */
export const Default = previewStory(() => <AnimatedNumberPreview />)
