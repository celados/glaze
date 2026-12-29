import type { Meta } from 'storybook-solidjs-vite'

import { ExpandableControlPreview } from '../../previews/action-controls-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Expandable Control' } satisfies Meta

export default meta

/** Source-derived interactive action control. */
export const Default = previewStory(() => <ExpandableControlPreview />)
