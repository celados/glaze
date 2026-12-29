import type { Meta } from 'storybook-solidjs-vite'

import { BouncyAccordionPreview } from '../../previews/overlay-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Bouncy Accordion' } satisfies Meta

export default meta

/**
 * Connected rows separate around the expanded panel while height and corners
 * settle together.
 */
export const Default = previewStory(() => <BouncyAccordionPreview />)
