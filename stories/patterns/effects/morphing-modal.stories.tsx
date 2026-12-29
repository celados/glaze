import type { Meta } from 'storybook-solidjs-vite'

import { MorphingModalPreview } from '../../previews/modal-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Morphing Modal' } satisfies Meta

export default meta

/**
 * A single panel that changes shape as you move through it. Content trades
 * places through a blur, while the surface follows its new dimensions.
 */
export const Default = previewStory((context) => (
	<MorphingModalPreview placement={context.placement} portal={context.portal} />
))

/** The panel opens centered instead of from the bottom edge. */
export const Center = previewStory(
	(context) => (
		<MorphingModalPreview placement="center" portal={context.portal} />
	),
	{ placement: 'center' },
)
