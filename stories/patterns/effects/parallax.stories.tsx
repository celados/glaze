import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Parallax' } satisfies Meta

export default meta

/** Scroll through a layered image with depth and opposing movement. */
export const Default = previewStory(() => <GesturePreview id="parallax" />)
