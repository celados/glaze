import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Scroll To' } satisfies Meta

export default meta

/** Jump between page sections with a consistent offset. */
export const Default = previewStory(() => <GesturePreview id="scroll-to" />)
