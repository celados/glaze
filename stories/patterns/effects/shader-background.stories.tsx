import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Shader Background' } satisfies Meta

export default meta

/** Explore animated shader backgrounds and their color presets. */
export const Default = previewStory(() => (
	<GesturePreview id="shader-background" />
))
