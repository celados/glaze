import type { Meta } from 'storybook-solidjs-vite'

import { CommandPalettePreview } from '../../previews/data-controls-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Command Palette' } satisfies Meta

export default meta

/** Grouped command search with keyboard navigation. */
export const Default = previewStory(() => <CommandPalettePreview />)
