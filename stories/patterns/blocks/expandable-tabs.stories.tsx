import type { Meta } from 'storybook-solidjs-vite'

import { ExpandableTabsPreview } from '../../previews/compact-blocks-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Blocks/Expandable Tabs' } satisfies Meta

export default meta

/** A dock expands to the measured size of its menu panels. */
export const Default = previewStory(() => <ExpandableTabsPreview />)
