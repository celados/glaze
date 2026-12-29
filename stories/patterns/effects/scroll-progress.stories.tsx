import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Scroll Progress' } satisfies Meta

export default meta

/** Track your position with a progress bar and circular indicator. */
export const Default = previewStory(() => (
	<GesturePreview id="scroll-progress" />
))
