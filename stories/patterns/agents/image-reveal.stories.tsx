import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { ImagePreview } from '../../previews/visual-effects-preview'

const meta = { title: 'Patterns/Agents/Image Reveal' } satisfies Meta

export default meta

/**
 * An organic mosaic, mechanical grid or gradient sweep that resolves into the
 * finished image.
 */
export const Default = previewStory(() => <ImagePreview />)

/**
 * The same scenario with its diagnostic controls (state readouts, reset,
 * disable).
 */
export const Controls = previewStory(() => <ImagePreview />, {
	flags: ['controls'],
})
