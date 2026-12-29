import type { Meta } from 'storybook-solidjs-vite'

import { OverflowActionsPreview } from '../../previews/compact-blocks-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Overflow Actions' } satisfies Meta

export default meta

/** A measured action rail reveals additional commands. */
export const Default = previewStory(() => <OverflowActionsPreview />)
