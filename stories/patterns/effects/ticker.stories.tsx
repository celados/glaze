import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { NumberTickerPreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Number Ticker' } satisfies Meta

export default meta

/**
 * Persistent place-value columns roll to live values and preserve locale
 * separators.
 */
export const Default = previewStory(() => <NumberTickerPreview />)
