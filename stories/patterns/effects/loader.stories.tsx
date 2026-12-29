import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { LoaderPreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Loader' } satisfies Meta

export default meta

/**
 * Seventeen source loaders include SVG shape morphing, metaballs, helix and
 * terminal frames.
 */
export const Default = previewStory(() => <LoaderPreview />)
