import type { Meta } from 'storybook-solidjs-vite'

import { BeamPreview } from '../../previews/border-beam-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Border Beam' } satisfies Meta

export default meta

/**
 * A moving rainbow glow around cards and controls. Layered light, soft bloom
 * and a traveling highlight.
 */
export const Default = previewStory(() => <BeamPreview />)

/**
 * The same scenario with its diagnostic controls (state readouts, reset,
 * disable).
 */
export const Controls = previewStory(() => <BeamPreview />, {
	flags: ['controls'],
})
