import type { Meta } from 'storybook-solidjs-vite'

import {
	ButtonMetallicPausedProbe,
	ButtonMetallicPreview,
} from '../../previews/button-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Metallic Button' } satisfies Meta

export default meta

/**
 * A quiet chrome rim drifts behind a neutral face while a soft reflection
 * crosses on hover. Paused and reduced-motion states keep the material without
 * movement.
 */
export const Default = previewStory(() => <ButtonMetallicPreview />)

/** A paused rim keeps its material without movement. */
export const Paused = previewStory(() => <ButtonMetallicPausedProbe />)
