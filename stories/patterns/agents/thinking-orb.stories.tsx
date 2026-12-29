import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { OrbPreview } from '../../previews/visual-effects-preview'

const meta = { title: 'Patterns/Agents/Thinking Orb' } satisfies Meta

export default meta

/**
 * Nine hand-tuned particle states for an agent at work. From a quiet inline
 * signal to a full avatar.
 */
export const Default = previewStory(() => <OrbPreview />)
