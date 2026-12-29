import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Smooth Scroll' } satisfies Meta

export default meta

/** Scroll through a contained area with eased movement. */
export const Default = previewStory(() => <GesturePreview id="smooth-scroll" />)
