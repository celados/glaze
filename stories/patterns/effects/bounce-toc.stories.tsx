import type { Meta } from 'storybook-solidjs-vite'

import { BounceTocPreview } from '../../previews/navigation-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Bounce TOC' } satisfies Meta

export default meta

/**
 * A table of contents whose active dot bounces along an arc to the selected
 * entry.
 */
export const Default = previewStory(() => <BounceTocPreview />)
