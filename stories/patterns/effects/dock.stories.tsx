import type { Meta } from 'storybook-solidjs-vite'

import { DockPreview } from '../../previews/navigation-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Dock' } satisfies Meta

export default meta

/** Dock with the complete source preview. */
export const Default = previewStory(() => <DockPreview />)
