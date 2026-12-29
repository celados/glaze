import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { TextScramblePreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Text Scramble' } satisfies Meta

export default meta

/** Changing phrases scramble unresolved characters, then settle left to right. */
export const Default = previewStory(() => <TextScramblePreview />)
