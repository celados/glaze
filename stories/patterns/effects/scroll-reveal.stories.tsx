import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Scroll Reveal' } satisfies Meta

export default meta

/** Reveal content as it enters the scroll area. */
export const Default = previewStory(() => <GesturePreview id="scroll-reveal" />)
