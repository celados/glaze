import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { AnimatedBadgePreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Animated Badge' } satisfies Meta

export default meta

/**
 * Six status colors combine rolling labels and icons, width springs and an
 * optional loading pulse.
 */
export const Default = previewStory(() => <AnimatedBadgePreview />)
