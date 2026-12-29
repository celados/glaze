import type { Meta } from 'storybook-solidjs-vite'

import { ExpandableActionBarPreview } from '../../previews/compact-blocks-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Expandable Action Bar' } satisfies Meta

export default meta

/** An action rail reveals labels while its highlight follows selection. */
export const Default = previewStory(() => <ExpandableActionBarPreview />)
