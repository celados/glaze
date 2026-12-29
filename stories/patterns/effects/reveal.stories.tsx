import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { TextRevealPreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Text Reveal' } satisfies Meta

export default meta

/**
 * Words or characters reveal with a spring, stagger and blur without losing
 * whitespace.
 */
export const Default = previewStory(() => <TextRevealPreview />)
