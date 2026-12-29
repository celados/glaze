import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { TiltCardPreview } from '../../previews/tilt-preview'

const meta = { title: 'Patterns/Effects/Tilt Card' } satisfies Meta

export default meta

/**
 * A surface that follows your cursor. Perspective, spring inertia and a moving
 * highlight, working together as one quiet interaction.
 */
export const Default = previewStory(() => <TiltCardPreview />)
