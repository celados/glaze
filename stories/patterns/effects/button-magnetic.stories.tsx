import type { Meta } from 'storybook-solidjs-vite'

import { ButtonMagneticPreview } from '../../previews/button-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Magnetic Button' } satisfies Meta

export default meta

/**
 * Buttons pull toward a fine pointer with per-instance strength, then spring
 * back to center when the pointer leaves.
 */
export const Default = previewStory(() => <ButtonMagneticPreview />)
